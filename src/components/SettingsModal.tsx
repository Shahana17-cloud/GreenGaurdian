import React, { useState } from 'react';
import {
  Settings,
  Database,
  Smartphone,
  Check,
  Copy,
  Volume2,
  VolumeX,
  Flashlight,
  ExternalLink,
  Shield,
  Save,
  CheckCircle,
} from 'lucide-react';
import { firebaseService, FirebaseCustomConfig } from '../services/firebase';
import { deviceService } from '../services/device';
import { soundEngine } from '../services/audio';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isCloudConnected: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  isCloudConnected,
}) => {
  const [activeTab, setActiveTab] = useState<'firebase' | 'android' | 'diagnostics'>('firebase');

  const existingConfig = firebaseService.getSavedConfig();
  const [apiKey, setApiKey] = useState(existingConfig?.apiKey || '');
  const [authDomain, setAuthDomain] = useState(existingConfig?.authDomain || '');
  const [databaseURL, setDatabaseURL] = useState(existingConfig?.databaseURL || '');
  const [projectId, setProjectId] = useState(existingConfig?.projectId || '');
  const [configSaved, setConfigSaved] = useState(false);

  const [copiedCapConfig, setCopiedCapConfig] = useState(false);
  const [copiedManifest, setCopiedManifest] = useState(false);
  const [isTestSirenPlaying, setIsTestSirenPlaying] = useState(false);

  if (!isOpen) return null;

  const handleSaveFirebaseConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!databaseURL.trim()) return;

    const cfg: FirebaseCustomConfig = {
      apiKey: apiKey.trim(),
      authDomain: authDomain.trim(),
      databaseURL: databaseURL.trim(),
      projectId: projectId.trim(),
    };

    firebaseService.saveConfig(cfg);
    setConfigSaved(true);
    setTimeout(() => setConfigSaved(false), 3000);
  };

  const handleCopyCapConfig = () => {
    navigator.clipboard.writeText(deviceService.getCapacitorConfigJson());
    setCopiedCapConfig(true);
    setTimeout(() => setCopiedCapConfig(false), 2500);
  };

  const handleCopyManifest = () => {
    navigator.clipboard.writeText(deviceService.getAndroidManifestPermissionsXml());
    setCopiedManifest(true);
    setTimeout(() => setCopiedManifest(false), 2500);
  };

  const toggleTestSiren = () => {
    if (isTestSirenPlaying) {
      soundEngine.stopSiren();
      setIsTestSirenPlaying(false);
    } else {
      soundEngine.startSiren(0.3); // low test volume
      setIsTestSirenPlaying(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm animate-in fade-in select-none">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 text-slate-800 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">GreenGuardian System</h3>
              <p className="text-xs text-slate-500">Firebase & Capacitor Android Bridge</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings modal"
            className="text-slate-400 hover:text-slate-600 p-1 text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl mb-4 border border-slate-200 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('firebase')}
            className={`py-2 rounded-lg transition-all ${
              activeTab === 'firebase'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200 font-bold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Firebase RTDB
          </button>
          <button
            onClick={() => setActiveTab('android')}
            className={`py-2 rounded-lg transition-all ${
              activeTab === 'android'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200 font-bold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Android & Acode
          </button>
          <button
            onClick={() => setActiveTab('diagnostics')}
            className={`py-2 rounded-lg transition-all ${
              activeTab === 'diagnostics'
                ? 'bg-white text-slate-900 shadow-sm border border-slate-200 font-bold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Hardware Test
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
          {activeTab === 'firebase' && (
            <div>
              {/* Status Banner */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-emerald-600" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">Database Status</p>
                    <p className="text-[11px] text-slate-500">
                      {isCloudConnected ? 'Connected to Firebase RTDB' : 'Active Local Engine (BroadcastChannel)'}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                    isCloudConnected
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {isCloudConnected ? 'Live Cloud' : 'Local RTDB'}
                </span>
              </div>

              {configSaved && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 mb-3">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium">Firebase parameters saved and re-initialized!</span>
                </div>
              )}

              <form onSubmit={handleSaveFirebaseConfig} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Database URL (RTDB)
                  </label>
                  <input
                    type="text"
                    value={databaseURL}
                    onChange={(e) => setDatabaseURL(e.target.value)}
                    placeholder="https://your-project-default-rtdb.firebaseio.com"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    API Key
                  </label>
                  <input
                    type="text"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:bg-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Project ID
                    </label>
                    <input
                      type="text"
                      value={projectId}
                      onChange={(e) => setProjectId(e.target.value)}
                      placeholder="green-guardian"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Auth Domain
                    </label>
                    <input
                      type="text"
                      value={authDomain}
                      onChange={(e) => setAuthDomain(e.target.value)}
                      placeholder="project.firebaseapp.com"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs font-mono focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#15803d] hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all mt-2"
                >
                  <Save className="w-3.5 h-3.5" /> Save & Connect Firebase
                </button>
              </form>
            </div>
          )}

          {activeTab === 'android' && (
            <div className="space-y-3">
              {/* Direct PWA Mobile Install Action */}
              <PWAInstallButton variant="card" />

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-emerald-700 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4" /> Capacitor CLI & Acode Build Guide
                  </span>
                </div>
                <p className="text-slate-600 text-[11px]">
                  Build GreenGuardian directly into an Android APK on Acode or Capacitor:
                </p>
                <ol className="list-decimal list-inside space-y-1 mt-2 text-slate-800 font-mono text-[11px]">
                  <li>npm run build</li>
                  <li>npx cap add android</li>
                  <li>npx cap sync</li>
                  <li>npx cap open android</li>
                </ol>
              </div>

              {/* capacitor.config.json export */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-slate-800">capacitor.config.json</span>
                  <button
                    onClick={handleCopyCapConfig}
                    className="text-emerald-700 hover:text-emerald-800 text-xs font-bold flex items-center gap-1"
                  >
                    {copiedCapConfig ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCapConfig ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="text-[10px] text-slate-700 font-mono bg-white p-2.5 rounded-lg border border-slate-200 overflow-x-auto max-h-24">
                  {deviceService.getCapacitorConfigJson()}
                </pre>
              </div>

              {/* AndroidManifest permissions */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-slate-800">AndroidManifest.xml Permissions</span>
                  <button
                    onClick={handleCopyManifest}
                    className="text-emerald-700 hover:text-emerald-800 text-xs font-bold flex items-center gap-1"
                  >
                    {copiedManifest ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedManifest ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="text-[10px] text-slate-700 font-mono bg-white p-2.5 rounded-lg border border-slate-200 overflow-x-auto max-h-24">
                  {deviceService.getAndroidManifestPermissionsXml()}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'diagnostics' && (
            <div className="space-y-3">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs font-bold text-slate-900 mb-1">Emergency Siren Synthesizer</p>
                <p className="text-[11px] text-slate-500 mb-2.5">
                  Tests Web Audio API oscillating emergency alarm.
                </p>
                <button
                  onClick={toggleTestSiren}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    isTestSirenPlaying
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
                >
                  {isTestSirenPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{isTestSirenPlaying ? 'Stop Siren Test' : 'Test Siren Tone (Low Vol)'}</span>
                </button>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs font-bold text-slate-900 mb-1">Android Haptic Vibrate</p>
                <p className="text-[11px] text-slate-500 mb-2.5">
                  Sends SOS rhythmic vibration pattern [200ms, 100ms, 200ms, 400ms].
                </p>
                <button
                  onClick={() => deviceService.vibrate([200, 100, 200, 100, 400])}
                  className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold flex items-center justify-center gap-2 border border-slate-200 active:scale-95 transition-all"
                >
                  Trigger Haptic Vibration
                </button>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-xs font-bold text-slate-900 mb-1">Local Notifications</p>
                <p className="text-[11px] text-slate-500 mb-2.5">
                  Requests browser/Capacitor notification permission and dispatches a test alert.
                </p>
                <button
                  onClick={async () => {
                    const ok = await deviceService.sendNotification(
                      'GreenGuardian Security Check',
                      'Safe walk monitoring is active. Your GPS location is locked.'
                    );
                    if (!ok) {
                      alert('Please enable browser notification permissions to receive alerts.');
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold flex items-center justify-center gap-2 border border-slate-200 active:scale-95 transition-all"
                >
                  Test Local Notification
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
