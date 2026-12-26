import React from 'react';
import { Shield, Radio, Battery, Wifi, WifiOff, Cloud, CloudOff, Flashlight, Clock, Settings, User, Monitor, Smartphone } from 'lucide-react';
import { UserProfile } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  user: UserProfile;
  isOnline: boolean;
  isCloudConnected: boolean;
  accuracy: number;
  batteryLevel: number;
  isStrobeActive: boolean;
  onToggleStrobe: () => void;
  safetyTimerSecondsLeft: number | null;
  onOpenSafetyTimer: () => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
  hasActiveEmergency: boolean;
  viewMode?: 'mobile' | 'web';
  onToggleViewMode?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  isOnline,
  isCloudConnected,
  accuracy,
  batteryLevel,
  isStrobeActive,
  onToggleStrobe,
  safetyTimerSecondsLeft,
  onOpenSafetyTimer,
  onOpenSettings,
  onOpenProfile,
  hasActiveEmergency,
  viewMode = 'mobile',
  onToggleViewMode,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#15803d] text-white shadow-md border-b border-emerald-800/30 px-3.5 sm:px-6 py-2.5 pt-safe">
      {/* Top row: Brand & Quick Hardware Toggles */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-white/20 text-white shadow-sm flex-shrink-0">
            <Shield className="w-5 h-5" />
            {hasActiveEmergency && (
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-red-500 border border-white"></span>
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white font-['Outfit']">
                GreenGuardian
                <span className="text-emerald-200 text-xs font-normal align-top ml-1">v2.4</span>
              </h1>
            </div>
            <p className="text-[11px] text-emerald-100 font-medium">Personal Safety & Green Mobility</p>
          </div>
        </div>

        {/* Right action icons & User Info */}
        <div className="flex items-center gap-2">
          {/* PWA Install Button */}
          <PWAInstallButton variant="navbar" />

          {/* Desktop Web / Mobile App Layout Switcher */}
          {onToggleViewMode && (
            <button
              onClick={onToggleViewMode}
              title={viewMode === 'mobile' ? 'Switch to Full Web Dashboard' : 'Switch to Mobile Phone Preview'}
              className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition-all"
            >
              {viewMode === 'mobile' ? (
                <>
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Web View</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile View</span>
                </>
              )}
            </button>
          )}

          {/* User info on tablet/desktop */}
          <div className="hidden lg:flex flex-col items-end mr-1 text-right">
            <span className="text-xs font-semibold text-white leading-tight">
              {user.fullname || 'Guardian User'}
            </span>
            <span className="text-[10px] text-emerald-200">Security Level: Verified</span>
          </div>

          {/* Strobe / Screen Flashlight button */}
          <button
            id="header-strobe-btn"
            onClick={onToggleStrobe}
            aria-label="Toggle screen strobe"
            className={`p-2 rounded-xl transition-all ${
              isStrobeActive
                ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/40 animate-pulse font-bold'
                : 'bg-white/20 text-white hover:bg-white/30 active:scale-95'
            }`}
            title="Emergency Strobe / Beacon Light"
          >
            <Flashlight className="w-4 h-4" />
          </button>

          {/* Safety Timer button */}
          <button
            id="header-timer-btn"
            onClick={onOpenSafetyTimer}
            aria-label="Safety Timer"
            className={`p-2 rounded-xl transition-all flex items-center gap-1 text-xs font-semibold ${
              safetyTimerSecondsLeft !== null
                ? 'bg-amber-400 text-slate-950 shadow-lg animate-pulse'
                : 'bg-white/20 text-white hover:bg-white/30 active:scale-95'
            }`}
            title="Safe Walk Countdown Timer"
          >
            <Clock className="w-4 h-4" />
            {safetyTimerSecondsLeft !== null && (
              <span className="font-mono text-[11px]">
                {Math.floor(safetyTimerSecondsLeft / 60)}:
                {(safetyTimerSecondsLeft % 60).toString().padStart(2, '0')}
              </span>
            )}
          </button>

          {/* Settings button */}
          <button
            id="header-settings-btn"
            onClick={onOpenSettings}
            aria-label="App Settings"
            className="p-2 rounded-xl bg-white/20 text-white hover:bg-white/30 active:scale-95 transition-all"
            title="Firebase & Capacitor Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* User profile avatar */}
          <button
            id="header-profile-btn"
            onClick={onOpenProfile}
            aria-label="User Profile"
            className="w-9 h-9 rounded-full bg-emerald-800 border-2 border-white/40 flex items-center justify-center text-xs font-bold text-white shadow-sm hover:scale-105 transition-all overflow-hidden"
            title="Guardian Profile"
          >
            {user.avatar ? (
              <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : user.fullname ? (
              user.fullname
                .split(' ')
                .map((n) => n[0])
                .join('')
                .substring(0, 2)
                .toUpperCase()
            ) : (
              <User className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Telemetry pill row */}
      <div className="mt-2 flex items-center justify-between text-[10px] text-emerald-100 bg-black/15 rounded-lg px-2.5 py-1 border border-white/10 font-medium">
        <div className="flex items-center gap-3">
          {/* GPS Accuracy */}
          <div className="flex items-center gap-1">
            <Radio className={`w-3 h-3 ${accuracy <= 20 ? 'text-emerald-200' : 'text-amber-300'}`} />
            <span>GPS ±{accuracy}m</span>
          </div>

          {/* Network */}
          <div className="flex items-center gap-1">
            {isOnline ? (
              <>
                <Wifi className="w-3 h-3 text-emerald-200" />
                <span>Online</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3 h-3 text-red-300" />
                <span className="text-red-200 font-bold">Offline Cache</span>
              </>
            )}
          </div>

          {/* Database mode */}
          <div className="hidden sm:flex items-center gap-1">
            {isCloudConnected ? (
              <>
                <Cloud className="w-3 h-3 text-emerald-200" />
                <span className="text-white font-bold">Firebase RTDB</span>
              </>
            ) : (
              <>
                <CloudOff className="w-3 h-3 text-amber-300" />
                <span>Local RTDB Engine</span>
              </>
            )}
          </div>
        </div>

        {/* Battery */}
        <div className="flex items-center gap-1">
          <Battery className="w-3 h-3 text-emerald-100" />
          <span>{batteryLevel}%</span>
        </div>
      </div>
    </header>
  );
};
