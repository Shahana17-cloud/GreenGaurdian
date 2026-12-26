import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Layers,
  Crosshair,
  ShieldCheck,
  Building2,
  Phone,
  Navigation,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Bike,
  Compass,
} from 'lucide-react';
import { DevicePosition, deviceService } from '../services/device';
import { SafeHaven, GreenRoute, TileLayerType, EmergencySession, LiveLocationSession } from '../types';

interface MapTabProps {
  currentPosition: DevicePosition;
  safeHavens: SafeHaven[];
  greenRoutes: GreenRoute[];
  emergencySessions: EmergencySession[];
  liveSessions: LiveLocationSession[];
  onTriggerSos: () => void;
  onNavigateToHaven: (haven: SafeHaven) => void;
}

export const MapTab: React.FC<MapTabProps> = ({
  currentPosition,
  safeHavens,
  greenRoutes,
  emergencySessions,
  liveSessions,
  onTriggerSos,
  onNavigateToHaven,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const havenMarkersRef = useRef<L.LayerGroup | null>(null);
  const routeLayersRef = useRef<L.LayerGroup | null>(null);
  const emergencyMarkersRef = useRef<L.LayerGroup | null>(null);
  const hasAutoCenteredOnFixRef = useRef(false);

  const [activeTileType, setActiveTileType] = useState<TileLayerType>('google_hybrid');
  const [showSafeHavens, setShowSafeHavens] = useState(true);
  const [showGreenRoutes, setShowGreenRoutes] = useState(true);
  const [showLayersMenu, setShowLayersMenu] = useState(false);
  const [selectedHaven, setSelectedHaven] = useState<SafeHaven | null>(null);

  // Define tile URLs
  const getTileUrl = (type: TileLayerType) => {
    switch (type) {
      case 'google_hybrid':
        return 'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}';
      case 'google_streets':
        return 'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';
      case 'google_satellite':
        return 'https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}';
      case 'esri_satellite':
        return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      case 'carto_light':
        return 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
      case 'osm':
      default:
        return 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    }
  };

  const getTileAttribution = (type: TileLayerType) => {
    switch (type) {
      case 'google_hybrid':
      case 'google_streets':
      case 'google_satellite':
        return '&copy; Google Maps';
      case 'esri_satellite':
        return '&copy; Esri World Imagery';
      case 'carto_light':
        return '&copy; OpenStreetMap contributors &copy; CARTO';
      case 'osm':
      default:
        return '&copy; OpenStreetMap contributors';
    }
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const initialLat = currentPosition.latitude;
    const initialLng = currentPosition.longitude;

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 17, // Zoom straight to street level
      zoomControl: false,
      attributionControl: false,
    });

    // Custom attribution in bottom right corner
    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);

    // Initial Tile Layer
    const isGoogle = activeTileType.startsWith('google');
    const tileLayer = L.tileLayer(getTileUrl(activeTileType), {
      maxZoom: 20,
      subdomains: isGoogle ? ['0', '1', '2', '3'] : ['a', 'b', 'c'],
      attribution: getTileAttribution(activeTileType),
    }).addTo(map);
    tileLayerRef.current = tileLayer;

    // Layer groups
    havenMarkersRef.current = L.layerGroup().addTo(map);
    routeLayersRef.current = L.layerGroup().addTo(map);
    emergencyMarkersRef.current = L.layerGroup().addTo(map);

    // Create custom user marker with pulsing GPS ring
    const userIcon = L.divIcon({
      className: 'user-gps-marker',
      html: '<div class="core-dot"></div><div class="pulse-ring"></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    const userMarker = L.marker([initialLat, initialLng], { icon: userIcon }).addTo(map);
    userMarkerRef.current = userMarker;

    const accuracyCircle = L.circle([initialLat, initialLng], {
      radius: currentPosition.accuracy,
      color: '#1a73e8',
      fillColor: '#1a73e8',
      fillOpacity: 0.15,
      weight: 1.5,
    }).addTo(map);
    accuracyCircleRef.current = accuracyCircle;

    // Immediate auto-centering to street level
    map.setView([initialLat, initialLng], 17);

    // Immediate invalidateSize to prevent grey tile glitches in tabbed views
    map.invalidateSize();
    const t1 = setTimeout(() => map.invalidateSize(), 150);
    const t2 = setTimeout(() => map.invalidateSize(), 450);

    // Invalidate size on container layout changes
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    mapInstanceRef.current = map;

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Tile Layer when changed
  useEffect(() => {
    if (!mapInstanceRef.current || !tileLayerRef.current) return;
    mapInstanceRef.current.removeLayer(tileLayerRef.current);

    const isGoogle = activeTileType.startsWith('google');
    const newLayer = L.tileLayer(getTileUrl(activeTileType), {
      maxZoom: 20,
      subdomains: isGoogle ? ['0', '1', '2', '3'] : ['a', 'b', 'c'],
      attribution: getTileAttribution(activeTileType),
    }).addTo(mapInstanceRef.current);

    tileLayerRef.current = newLayer;
  }, [activeTileType]);

  // Update user position on GPS tick & auto-center on first hardware GPS lock
  useEffect(() => {
    if (!mapInstanceRef.current || !userMarkerRef.current || !accuracyCircleRef.current) return;
    const { latitude, longitude, accuracy } = currentPosition;
    const latLng = L.latLng(latitude, longitude);

    userMarkerRef.current.setLatLng(latLng);
    accuracyCircleRef.current.setLatLng(latLng);
    accuracyCircleRef.current.setRadius(accuracy);

    // Auto-center immediately on first real hardware lock or update
    if (!hasAutoCenteredOnFixRef.current && (deviceService.hasRealHardwareFix() || accuracy < 500)) {
      mapInstanceRef.current.setView([latitude, longitude], 17);
      mapInstanceRef.current.invalidateSize();
      hasAutoCenteredOnFixRef.current = true;
    }
  }, [currentPosition]);

  // Render Safe Havens
  useEffect(() => {
    if (!mapInstanceRef.current || !havenMarkersRef.current) return;
    havenMarkersRef.current.clearLayers();

    if (!showSafeHavens) return;

    safeHavens.forEach((haven) => {
      let iconColor = '#10b981'; // green default
      let iconSymbol = '🛡️';

      if (haven.category === 'police') {
        iconColor = '#3b82f6';
        iconSymbol = '👮';
      } else if (haven.category === 'hospital') {
        iconColor = '#ef4444';
        iconSymbol = '🏥';
      } else if (haven.category === 'pharmacy') {
        iconColor = '#14b8a6';
        iconSymbol = '💊';
      } else if (haven.category === 'transit_hub') {
        iconColor = '#8b5cf6';
        iconSymbol = '🚉';
      }

      const havenHtml = `
        <div class="haven-pin cursor-pointer transform hover:scale-110 transition-transform">
          <div style="background-color: ${iconColor};" class="w-8 h-8 rounded-2xl shadow-lg border-2 border-white flex items-center justify-center text-sm">
            ${iconSymbol}
          </div>
        </div>
      `;

      const customIcon = L.divIcon({
        html: havenHtml,
        className: 'haven-custom-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([haven.latitude, haven.longitude], { icon: customIcon });
      marker.on('click', () => {
        setSelectedHaven(haven);
      });

      havenMarkersRef.current?.addLayer(marker);
    });
  }, [safeHavens, showSafeHavens]);

  // Render Green Routes
  useEffect(() => {
    if (!mapInstanceRef.current || !routeLayersRef.current) return;
    routeLayersRef.current.clearLayers();

    if (!showGreenRoutes) return;

    greenRoutes.forEach((route) => {
      const color = route.type === 'walking' ? '#10b981' : route.type === 'cycling' ? '#06b6d4' : '#6366f1';
      const polyline = L.polyline(route.coordinates, {
        color,
        weight: 5,
        opacity: 0.8,
        dashArray: route.type === 'transit' ? '6, 8' : undefined,
      });

      polyline.bindPopup(`
        <div class="p-1 font-sans text-xs">
          <p class="font-bold text-slate-900">${route.name}</p>
          <p class="text-slate-600">🛡️ Safety Rating: <b>${route.safetyScore}%</b></p>
          <p class="text-emerald-700 font-semibold">🌱 Saved ${route.co2SavedKg}kg CO₂</p>
        </div>
      `);

      routeLayersRef.current?.addLayer(polyline);
    });
  }, [greenRoutes, showGreenRoutes]);

  // Render Emergency Sessions
  useEffect(() => {
    if (!mapInstanceRef.current || !emergencyMarkersRef.current) return;
    emergencyMarkersRef.current.clearLayers();

    emergencySessions.forEach((session) => {
      const sosHtml = `
        <div class="relative flex items-center justify-center w-10 h-10">
          <div class="absolute w-10 h-10 rounded-full bg-red-600/40 animate-ping"></div>
          <div class="relative w-6 h-6 rounded-full bg-red-600 border-2 border-white shadow-xl flex items-center justify-center text-white text-[10px] font-black">
            SOS
          </div>
        </div>
      `;

      const sosIcon = L.divIcon({
        html: sosHtml,
        className: 'emergency-sos-marker',
        iconSize: [40, 40],
        iconAnchor: [20, 20],
      });

      const m = L.marker([session.latitude, session.longitude], { icon: sosIcon });
      m.bindPopup(`
        <div class="text-xs p-1 text-slate-900">
          <p class="font-bold text-red-600">⚠️ ACTIVE EMERGENCY</p>
          <p class="text-slate-700">User: ${session.userName || 'Anonymous'}</p>
          <p class="text-slate-500">Triggered: ${new Date(session.createdAt).toLocaleTimeString()}</p>
        </div>
      `);
      emergencyMarkersRef.current?.addLayer(m);
    });
  }, [emergencySessions]);

  // Center on user position with hardware GPS re-query
  const handleRecenter = async () => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.setView([currentPosition.latitude, currentPosition.longitude], 17);
    mapInstanceRef.current.invalidateSize();
    try {
      const freshPos = await deviceService.forceRefreshLocation();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([freshPos.latitude, freshPos.longitude], 17);
        mapInstanceRef.current.invalidateSize();
      }
    } catch {
      // Handled via central notification in App.tsx
    }
  };

  return (
    <div className="relative w-full h-[calc(100vh-135px)] bg-slate-100 overflow-hidden select-none">
      {/* Map Container */}
      <div ref={mapContainerRef} id="leaflet-map-canvas" className="w-full h-full z-0" />

      {/* Live GPS Active Badge (Top Left) */}
      <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-2.5">
        <div
          className={`w-2.5 h-2.5 rounded-full ${
            deviceService.hasRealHardwareFix() ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500 animate-ping'
          }`}
        />
        <span className="text-xs font-bold text-slate-800 tracking-tight">
          {deviceService.hasRealHardwareFix() ? 'HARDWARE GPS: LOCKED' : 'ACQUIRING GPS LOCK...'}
        </span>
        <span className="text-[11px] text-slate-500">| ±{currentPosition.accuracy}m</span>
      </div>

      {/* Floating Map Controls Top-Right */}
      <div className="absolute top-3 right-3 z-10 flex flex-col gap-2">
        {/* Recenter Button */}
        <button
          id="map-recenter-btn"
          onClick={handleRecenter}
          aria-label="Re-center map on my location"
          className="w-10 h-10 rounded-xl bg-white text-slate-700 border border-slate-200 shadow-md flex items-center justify-center active:scale-90 transition-all hover:bg-slate-50 hover:text-emerald-700"
          title="Recenter GPS"
        >
          <Crosshair className="w-5 h-5" />
        </button>

        {/* Tile / Overlays Switcher Toggle */}
        <button
          id="map-layers-toggle-btn"
          onClick={() => setShowLayersMenu(!showLayersMenu)}
          aria-label="Map Layers and Basemaps"
          className={`w-10 h-10 rounded-xl border shadow-md flex items-center justify-center active:scale-90 transition-all ${
            showLayersMenu
              ? 'bg-[#15803d] text-white border-emerald-700'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
          title="Change Layer"
        >
          <Layers className="w-5 h-5" />
        </button>
      </div>

      {/* Layers Menu Popup */}
      {showLayersMenu && (
        <div className="absolute top-15 right-3 z-20 w-64 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 p-4 shadow-xl text-slate-800 text-xs animate-in fade-in zoom-in-95">
          <p className="font-bold text-[11px] uppercase tracking-widest text-slate-400 mb-2">Base Map Layer</p>
          <div className="grid grid-cols-2 gap-1.5 mb-3">
            <button
              onClick={() => setActiveTileType('google_hybrid')}
              className={`p-2 rounded-xl text-center border font-semibold text-[11px] ${
                activeTileType === 'google_hybrid'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-500'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Google Hybrid
            </button>
            <button
              onClick={() => setActiveTileType('google_streets')}
              className={`p-2 rounded-xl text-center border font-semibold text-[11px] ${
                activeTileType === 'google_streets'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-500'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Google Streets
            </button>
            <button
              onClick={() => setActiveTileType('google_satellite')}
              className={`p-2 rounded-xl text-center border font-semibold text-[11px] ${
                activeTileType === 'google_satellite'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-500'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Google Satellite
            </button>
            <button
              onClick={() => setActiveTileType('osm')}
              className={`p-2 rounded-xl text-center border font-semibold text-[11px] ${
                activeTileType === 'osm'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-500'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              OpenStreetMap
            </button>
          </div>

          <p className="font-bold text-[11px] uppercase tracking-widest text-slate-400 mb-2">Map Overlays</p>
          <div className="space-y-2">
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 cursor-pointer">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Verified Safe Havens
              </span>
              <input
                type="checkbox"
                checked={showSafeHavens}
                onChange={(e) => setShowSafeHavens(e.target.checked)}
                className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 cursor-pointer">
              <span className="flex items-center gap-2 font-medium text-slate-700">
                <Bike className="w-4 h-4 text-emerald-600" />
                Green Mobility Routes
              </span>
              <input
                type="checkbox"
                checked={showGreenRoutes}
                onChange={(e) => setShowGreenRoutes(e.target.checked)}
                className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}

      {/* Floating Bottom Quick Action Cards */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-col gap-2.5 max-w-md mx-auto">
        {/* If a haven is selected, show detail card */}
        {selectedHaven && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xl text-slate-800 animate-in slide-in-from-bottom-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {selectedHaven.category.replace('_', ' ')}
                  </span>
                  {selectedHaven.verified && (
                    <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" /> 24/7 Verified Safe
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-bold text-slate-900 mt-1">{selectedHaven.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{selectedHaven.address}</p>
                <p className="text-[11px] text-slate-400 mt-0.5 font-medium">Hours: {selectedHaven.openHours}</p>
              </div>
              <button
                onClick={() => setSelectedHaven(null)}
                className="text-slate-400 hover:text-slate-600 text-sm p-1 rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => onNavigateToHaven(selectedHaven)}
                className="flex-1 py-2 px-3 rounded-xl bg-[#15803d] hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
              >
                <Navigation className="w-3.5 h-3.5" /> Navigate to Haven
              </button>
              {selectedHaven.phone && (
                <a
                  href={`tel:${selectedHaven.phone}`}
                  className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1 border border-slate-200"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600" /> Call
                </a>
              )}
            </div>
          </div>
        )}

        {/* Environmental Security Score Summary Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Environmental Security Score
            </h3>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
              Optimal Route Available
            </span>
          </div>
          <div className="flex items-end gap-3 my-1.5">
            <div className="text-3xl font-black text-slate-900 leading-none">
              94<span className="text-lg text-slate-400 font-medium">/100</span>
            </div>
            <div className="flex-grow h-2.5 bg-slate-100 rounded-full overflow-hidden mb-1">
              <div className="h-full bg-emerald-500 rounded-full" style={{ width: '94%' }}></div>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>High Safety • {safeHavens.length} Safe Havens nearby</span>
            <button
              onClick={() => {
                const nearest = safeHavens[0];
                if (nearest) {
                  setSelectedHaven(nearest);
                  if (mapInstanceRef.current) {
                    mapInstanceRef.current.flyTo([nearest.latitude, nearest.longitude], 17);
                  }
                }
              }}
              className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1"
            >
              <Building2 className="w-3.5 h-3.5" /> View Nearest
            </button>
          </div>
        </div>

        {/* Quick SOS Card */}
        <div
          id="map-quick-sos-card"
          onClick={onTriggerSos}
          className="bg-[#ef4444] rounded-2xl p-3 shadow-[0_8px_25px_rgba(239,68,68,0.3)] flex items-center justify-between text-white cursor-pointer hover:bg-red-600 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Flame className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">TRIGGER EMERGENCY SOS</p>
              <p className="text-[11px] text-red-100">Alert emergency contacts with live GPS</p>
            </div>
          </div>
          <span className="text-xs font-black bg-white text-red-600 px-3 py-1.5 rounded-xl shadow-sm">
            SOS
          </span>
        </div>
      </div>
    </div>
  );
};
