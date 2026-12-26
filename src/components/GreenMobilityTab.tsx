import React, { useState } from 'react';
import {
  Leaf,
  Footprints,
  Bike,
  Bus,
  ShieldCheck,
  TrendingUp,
  Award,
  Navigation,
  Sparkles,
  Zap,
  Flame,
  CheckCircle2,
} from 'lucide-react';
import { GreenRoute } from '../types';

interface GreenMobilityTabProps {
  greenRoutes: GreenRoute[];
  onSelectRoute: (route: GreenRoute) => void;
  onStartLiveTrip: (mode: 'walking' | 'cycling' | 'transit', routeName: string) => void;
}

export const GreenMobilityTab: React.FC<GreenMobilityTabProps> = ({
  greenRoutes,
  onSelectRoute,
  onStartLiveTrip,
}) => {
  const [selectedMode, setSelectedMode] = useState<'walking' | 'cycling' | 'transit'>('walking');
  const [activeStartedRoute, setActiveStartedRoute] = useState<string | null>(null);

  // Simulated cumulative eco stats
  const [ecoStats, setEcoStats] = useState({
    co2SavedKg: 14.8,
    cleanDistanceKm: 64.2,
    caloriesBurned: 2450,
    greenPoints: 320,
    treesEquivalent: 1.2,
  });

  const filteredRoutes = greenRoutes.filter((r) => r.type === selectedMode);

  const handleStartTrip = (route: GreenRoute) => {
    setActiveStartedRoute(route.id);
    onStartLiveTrip(route.type, route.name);
    // Add points
    setEcoStats((prev) => ({
      ...prev,
      co2SavedKg: Math.round((prev.co2SavedKg + route.co2SavedKg) * 10) / 10,
      greenPoints: prev.greenPoints + 25,
      cleanDistanceKm: Math.round((prev.cleanDistanceKm + route.distanceKm) * 10) / 10,
    }));
  };

  return (
    <div className="w-full h-[calc(100vh-135px)] overflow-y-auto px-4 py-3 pb-24 text-slate-800 select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-black tracking-tight text-slate-900 flex items-center gap-2 font-['Outfit']">
            <Leaf className="w-5 h-5 text-emerald-600" />
            Green Mobility & Safe Routes
          </h2>
          <p className="text-xs text-slate-500">Zero-emission travel with maximum pedestrian safety</p>
        </div>
      </div>

      {/* Eco Impact Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mb-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Eco Impact Score
          </span>
          <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
            Level 4 Eco-Guardian
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">CO₂ Avoided</p>
            <p className="text-xl font-black text-slate-900 mt-0.5">{ecoStats.co2SavedKg}kg</p>
            <span className="text-[10px] text-slate-500">~{ecoStats.treesEquivalent} trees planted</span>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Green Dist</p>
            <p className="text-xl font-black text-slate-900 mt-0.5">{ecoStats.cleanDistanceKm}km</p>
            <span className="text-[10px] text-slate-500">Zero tailpipe</span>
          </div>

          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Eco Points</p>
            <p className="text-xl font-black text-emerald-700 mt-0.5">{ecoStats.greenPoints}</p>
            <span className="text-[10px] text-slate-500">Earn rewards</span>
          </div>
        </div>
      </div>

      {/* Transit Mode Switcher */}
      <div className="mb-4">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
          Select Safe Travel Mode
        </p>
        <div className="grid grid-cols-3 gap-2">
          <button
            id="mode-walking-btn"
            onClick={() => setSelectedMode('walking')}
            className={`py-3 px-2 rounded-xl border font-bold text-xs flex flex-col items-center gap-1.5 transition-all shadow-sm ${
              selectedMode === 'walking'
                ? 'bg-[#15803d] text-white border-emerald-700 scale-102'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Footprints className="w-5 h-5" />
            <span>Walking Safe</span>
          </button>

          <button
            id="mode-cycling-btn"
            onClick={() => setSelectedMode('cycling')}
            className={`py-3 px-2 rounded-xl border font-bold text-xs flex flex-col items-center gap-1.5 transition-all shadow-sm ${
              selectedMode === 'cycling'
                ? 'bg-[#15803d] text-white border-emerald-700 scale-102'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bike className="w-5 h-5" />
            <span>Cycle / E-Scoot</span>
          </button>

          <button
            id="mode-transit-btn"
            onClick={() => setSelectedMode('transit')}
            className={`py-3 px-2 rounded-xl border font-bold text-xs flex flex-col items-center gap-1.5 transition-all shadow-sm ${
              selectedMode === 'transit'
                ? 'bg-[#15803d] text-white border-emerald-700 scale-102'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bus className="w-5 h-5" />
            <span>Green Transit</span>
          </button>
        </div>
      </div>

      {/* Verified Safe Green Routes List */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Recommended Verified Corridors
          </p>
          <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> High Lighting & CCTV
          </span>
        </div>

        <div className="space-y-3">
          {filteredRoutes.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-2xl border border-slate-200">
              <p className="text-xs text-slate-500">No specific routes for this mode nearby.</p>
            </div>
          ) : (
            filteredRoutes.map((route) => (
              <div
                key={route.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm hover:border-slate-300 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{route.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {route.distanceKm} km &bull; Approx. {route.durationMin} mins
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <ShieldCheck className="w-3.5 h-3.5" /> {route.safetyScore}% Safe
                    </span>
                  </div>
                </div>

                {/* Safety Perks Badges */}
                <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                  {route.wellLit && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                      💡 100% Well Lit
                    </span>
                  )}
                  {route.hasCCTV && (
                    <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-medium">
                      📹 Monitored CCTV
                    </span>
                  )}
                  {route.hasGreenway && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                      🌿 Protected Greenway
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-medium">
                    🌱 -{route.co2SavedKg} kg CO₂
                  </span>
                </div>

                {/* Navigation Button */}
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
                  <button
                    onClick={() => onSelectRoute(route)}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-200 active:scale-95 transition-all"
                  >
                    View on Map
                  </button>

                  <button
                    onClick={() => handleStartTrip(route)}
                    className={`flex-1 py-2 px-3 rounded-xl text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all ${
                      activeStartedRoute === route.id
                        ? 'bg-emerald-800 border border-emerald-700'
                        : 'bg-[#15803d] hover:bg-emerald-700'
                    }`}
                  >
                    {activeStartedRoute === route.id ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Tracking Trip
                      </>
                    ) : (
                      <>
                        <Navigation className="w-3.5 h-3.5" /> Start Safe Trip
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
