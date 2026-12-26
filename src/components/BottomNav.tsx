import React from 'react';
import { Map, Leaf, Users, Radio, Flame } from 'lucide-react';
import { ActiveTab } from '../types';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onTriggerSos: () => void;
  hasActiveEmergency: boolean;
  isSharingLive: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  onTriggerSos,
  hasActiveEmergency,
  isSharingLive,
}) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 pb-safe select-none shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
      <div className="max-w-md mx-auto flex items-center justify-between relative">
        {/* Tab 1: Map */}
        <button
          id="nav-tab-map"
          onClick={() => onSelectTab('map')}
          className={`flex-1 py-1.5 flex flex-col items-center gap-1 transition-all ${
            activeTab === 'map' ? 'text-emerald-700 font-bold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Map className="w-5 h-5" />
          <span className="text-[10px] tracking-tight">Safe Map</span>
        </button>

        {/* Tab 2: Green Mobility Routes */}
        <button
          id="nav-tab-routes"
          onClick={() => onSelectTab('routes')}
          className={`flex-1 py-1.5 flex flex-col items-center gap-1 transition-all ${
            activeTab === 'routes' ? 'text-emerald-700 font-bold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Leaf className="w-5 h-5" />
          <span className="text-[10px] tracking-tight">Eco Routes</span>
        </button>

        {/* Center: Prominent SOS Button */}
        <div className="relative -top-5 px-1.5">
          <button
            id="nav-center-sos-btn"
            onClick={onTriggerSos}
            aria-label="Trigger Emergency SOS"
            className={`w-14 h-14 rounded-full flex flex-col items-center justify-center text-white shadow-[0_8px_25px_rgba(239,68,68,0.4)] transition-transform active:scale-90 ${
              hasActiveEmergency
                ? 'bg-red-600 animate-ping border-4 border-white'
                : 'bg-[#ef4444] hover:bg-red-600 border-4 border-white'
            }`}
          >
            <Flame className="w-6 h-6 animate-pulse" />
            <span className="text-[9px] font-black uppercase tracking-tighter -mt-0.5">SOS</span>
          </button>
        </div>

        {/* Tab 3: Guardians / Contacts */}
        <button
          id="nav-tab-contacts"
          onClick={() => onSelectTab('contacts')}
          className={`flex-1 py-1.5 flex flex-col items-center gap-1 transition-all ${
            activeTab === 'contacts' ? 'text-emerald-700 font-bold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[10px] tracking-tight">Guardians</span>
        </button>

        {/* Tab 4: Live Share */}
        <button
          id="nav-tab-share"
          onClick={() => onSelectTab('share')}
          className={`flex-1 py-1.5 flex flex-col items-center gap-1 transition-all relative ${
            activeTab === 'share' ? 'text-emerald-700 font-bold' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Radio className="w-5 h-5" />
          <span className="text-[10px] tracking-tight">Live Share</span>
          {isSharingLive && (
            <span className="absolute top-1 right-3 w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          )}
        </button>
      </div>
    </nav>
  );
};
