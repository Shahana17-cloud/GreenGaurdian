import React, { useState } from 'react';
import { Smartphone, Download, Check, Share, X, ArrowUpRight } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'navbar' | 'card' | 'banner';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'navbar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installedSuccess, setInstalledSuccess] = useState(false);

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        setInstalledSuccess(true);
      }
    } else if (isIOS) {
      setShowIOSGuide(true);
    } else {
      // Fallback for browsers that don't trigger beforeinstallprompt (e.g. Firefox, desktop Safari)
      setShowIOSGuide(true);
    }
  };

  if (isInstalled || installedSuccess) {
    if (variant === 'card') {
      return (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>GreenGuardian is installed on this device</span>
        </div>
      );
    }
    return null;
  }

  return (
    <>
      {variant === 'navbar' && (
        <button
          id="pwa-install-nav-btn"
          onClick={handleInstallClick}
          aria-label="Install GreenGuardian mobile app"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#15803d] hover:bg-emerald-700 text-white text-xs font-bold shadow-sm active:scale-95 transition-all"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>
      )}

      {variant === 'card' && (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-emerald-100 text-emerald-800">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Install Mobile App (PWA)</h4>
                <p className="text-[11px] text-slate-500">Run as a standalone app with offline GPS & zero lag</p>
              </div>
            </div>
          </div>
          <button
            onClick={handleInstallClick}
            className="w-full mt-2 py-2 rounded-lg bg-[#15803d] hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install on Device / Home Screen</span>
          </button>
        </div>
      )}

      {/* iOS Safari / Universal Installation Instructions Sheet */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900 font-['Outfit']">
                  Install on Mobile
                </h3>
              </div>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Install GreenGuardian to your phone's home screen for instantaneous access, full-screen map navigation, and offline safety.
            </p>

            <div className="space-y-3 mb-5">
              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#15803d] text-white text-xs font-bold">
                  1
                </span>
                <div className="text-xs text-slate-700">
                  <p className="font-semibold text-slate-900">Tap the Share button</p>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    In Safari or Chrome, tap the <Share className="inline w-3 h-3 text-emerald-700" /> Share icon or menu (⋮).
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#15803d] text-white text-xs font-bold">
                  2
                </span>
                <div className="text-xs text-slate-700">
                  <p className="font-semibold text-slate-900">Select "Add to Home Screen"</p>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Scroll down and tap <strong>Add to Home Screen</strong> <ArrowUpRight className="inline w-3 h-3 text-emerald-700" />.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#15803d] text-white text-xs font-bold">
                  3
                </span>
                <div className="text-xs text-slate-700">
                  <p className="font-semibold text-slate-900">Launch anytime</p>
                  <p className="text-slate-500 text-[11px] mt-0.5">
                    Opens like a native Android/iOS app with no browser address bar!
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
