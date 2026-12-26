import React, { useState } from 'react';
import {
  Share2,
  Radio,
  MapPin,
  Clock,
  Battery,
  Shield,
  Copy,
  Check,
  Power,
  ExternalLink,
  Users,
} from 'lucide-react';
import { LiveLocationSession } from '../types';
import { DevicePosition } from '../services/device';

interface LiveShareTabProps {
  currentPosition: DevicePosition;
  activeSessions: LiveLocationSession[];
  currentSession: LiveLocationSession | null;
  batteryLevel: number;
  userName: string;
  onStartSharing: (destination?: string) => Promise<void>;
  onStopSharing: () => Promise<void>;
}

export const LiveShareTab: React.FC<LiveShareTabProps> = ({
  currentPosition,
  activeSessions,
  currentSession,
  batteryLevel,
  userName,
  onStartSharing,
  onStopSharing,
}) => {
  const [destinationInput, setDestinationInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  const isSharing = Boolean(currentSession?.active);

  const shareableUrl = currentSession
    ? `${window.location.origin}?session=${currentSession.sessionId}`
    : '';

  const handleToggleShare = async () => {
    setIsStarting(true);
    try {
      if (isSharing) {
        await onStopSharing();
      } else {
        await onStartSharing(destinationInput.trim() || undefined);
        setDestinationInput('');
      }
    } finally {
      setIsStarting(false);
    }
  };

  const handleCopyLink = () => {
    if (!shareableUrl) return;
    navigator.clipboard.writeText(shareableUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="w-full h-[calc(100vh-135px)] overflow-y-auto px-4 py-3 pb-24 text-slate-800 select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-black tracking-tight text-slate-900 flex items-center gap-2 font-['Outfit']">
            <Share2 className="w-5 h-5 text-emerald-600" />
            Live Location Sharing
          </h2>
          <p className="text-xs text-slate-500">
            Realtime RTDB Channel: <span className="font-mono text-emerald-700 font-medium">liveLocations/</span>
          </p>
        </div>
      </div>

      {/* Primary Session Control Card */}
      <div className={`rounded-2xl border p-5 shadow-sm mb-5 transition-all ${
        isSharing
          ? 'bg-white border-2 border-emerald-600 ring-2 ring-emerald-600/10'
          : 'bg-white border-slate-200'
      }`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full ${isSharing ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'}`} />
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
              {isSharing ? 'Broadcasting Live Location' : 'Location Sharing Inactive'}
            </span>
          </div>
          {isSharing && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              LIVE RTDB
            </span>
          )}
        </div>

        {!isSharing ? (
          <div>
            <p className="text-xs text-slate-600 mb-3.5 leading-relaxed">
              Share your live path with guardians in real time. They can track your movement on Leaflet with speed, precision, and battery updates.
            </p>

            <div className="mb-3.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Optional Destination / Trip Note
              </label>
              <input
                type="text"
                value={destinationInput}
                onChange={(e) => setDestinationInput(e.target.value)}
                placeholder="e.g. Walking home from Metro Station"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white"
              />
            </div>

            <button
              id="live-share-start-btn"
              disabled={isStarting}
              onClick={handleToggleShare}
              className="w-full py-3 rounded-xl bg-[#15803d] hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
            >
              <Radio className="w-4 h-4" /> Start Live Location Sharing
            </button>
          </div>
        ) : (
          <div>
            {/* Live Telemetry Grid */}
            <div className="grid grid-cols-3 gap-2 text-center mb-3.5">
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Accuracy</span>
                <p className="font-mono text-xs font-bold text-slate-800 mt-0.5">
                  ±{currentPosition.accuracy}m
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Speed</span>
                <p className="font-mono text-xs font-bold text-slate-800 mt-0.5">
                  {currentPosition.speed ? `${currentPosition.speed} km/h` : '1.2 km/h'}
                </p>
              </div>

              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Battery</span>
                <p className="font-mono text-xs font-bold text-emerald-700 mt-0.5">
                  {batteryLevel}%
                </p>
              </div>
            </div>

            {/* Share Link Row & Direct Google Maps Pin */}
            <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200 mb-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-slate-600 truncate flex-1">
                  {shareableUrl}
                </span>
                <button
                  id="live-share-copy-btn"
                  onClick={handleCopyLink}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1 shrink-0 border border-slate-200 active:scale-95"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {/* Direct 1-tap Google Maps Pin Drop */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-medium">Native Google Maps Pin:</span>
                <a
                  href={`https://www.google.com/maps?q=${currentPosition.latitude},${currentPosition.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" /> Open in Google Maps
                </a>
              </div>
            </div>

            <button
              id="live-share-stop-btn"
              onClick={handleToggleShare}
              className="w-full py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <Power className="w-4 h-4" /> Stop Live Sharing Session
            </button>
          </div>
        )}
      </div>

      {/* Active Broadcasts in Network / Community */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            Active Realtime Sessions ({activeSessions.length})
          </p>
          <span className="text-[10px] text-slate-400">Firebase RTDB /liveLocations</span>
        </div>

        <div className="space-y-2.5">
          {activeSessions.length === 0 ? (
            <div className="text-center py-6 bg-white rounded-2xl border border-dashed border-slate-300">
              <p className="text-xs text-slate-500">No external live sessions active right now.</p>
            </div>
          ) : (
            activeSessions.map((s) => (
              <div
                key={s.sessionId}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-bold text-slate-900">{s.userName}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Lat: {s.latitude.toFixed(4)}, Lng: {s.longitude.toFixed(4)} (±{s.accuracy}m)
                  </p>
                </div>

                <a
                  href={`https://www.google.com/maps?q=${s.latitude},${s.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 border border-slate-200"
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Google Maps
                </a>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
