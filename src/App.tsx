/**
 * GreenGuardian - Android Personal Safety & Green Mobility Application
 * Lead Architect: Hybrid Android & Mobile Engineer
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { MapTab } from './components/MapTab';
import { GreenMobilityTab } from './components/GreenMobilityTab';
import { ContactsTab } from './components/ContactsTab';
import { LiveShareTab } from './components/LiveShareTab';
import { ProfileTab } from './components/ProfileTab';
import { EmergencyModal } from './components/EmergencyModal';
import { SafetyTimerModal } from './components/SafetyTimerModal';
import { SettingsModal } from './components/SettingsModal';

import { deviceService, DevicePosition } from './services/device';
import { firebaseService } from './services/firebase';
import { soundEngine } from './services/audio';
import { getNearbySafeHavens, getNearbyGreenRoutes } from './data/mockData';
import {
  UserProfile,
  EmergencyContact,
  EmergencySession,
  LiveLocationSession,
  SafeHaven,
  GreenRoute,
  ActiveTab,
} from './types';
import { Flashlight, ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<ActiveTab>('map');
  const [viewMode, setViewMode] = useState<'mobile' | 'web'>('mobile');

  // Modals
  const [isSosModalOpen, setIsSosModalOpen] = useState(false);
  const [isSafetyTimerModalOpen, setIsSafetyTimerModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Device & Telemetry State
  const [currentPosition, setCurrentPosition] = useState<DevicePosition>(() =>
    deviceService.getPosition()
  );
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [batteryLevel, setBatteryLevel] = useState(88);
  const [isStrobeActive, setIsStrobeActive] = useState(false);

  // Safety Timer state
  const [safetyTimerSecondsLeft, setSafetyTimerSecondsLeft] = useState<number | null>(null);

  // Firebase RTDB Data
  const [user, setUser] = useState<UserProfile>(() => firebaseService.getCurrentUser());
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [emergencySessions, setEmergencySessions] = useState<EmergencySession[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveLocationSession[]>([]);
  const [currentLiveSession, setCurrentLiveSession] = useState<LiveLocationSession | null>(null);
  const [activeEmergencySession, setActiveEmergencySession] = useState<EmergencySession | null>(null);

  // Toast banner
  const [toastMessage, setToastMessage] = useState<{ title: string; desc?: string } | null>(null);

  const showToast = (title: string, desc?: string) => {
    setToastMessage({ title, desc });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // 1. Initialize GPS Tracking & Device Telemetry
  useEffect(() => {
    const stopGps = deviceService.startTracking(
      (pos) => {
        setCurrentPosition(pos);
        // If currently sharing location, publish update to RTDB
        if (currentLiveSession && currentLiveSession.active) {
          firebaseService.publishLiveLocation({
            ...currentLiveSession,
            latitude: pos.latitude,
            longitude: pos.longitude,
            accuracy: pos.accuracy,
            speed: pos.speed,
            heading: pos.heading,
            updatedAt: Date.now(),
          });
        }
      },
      (err) => {
        showToast(
          err.code === 'PERMISSION_DENIED'
            ? 'Location Permission Required'
            : err.code === 'POSITION_UNAVAILABLE'
            ? 'GPS Sensor Unavailable'
            : 'GPS Satellite Timeout',
          err.message
        );
      }
    );

    // Battery
    deviceService.getBatteryInfo().then((b) => {
      if (b) setBatteryLevel(b.level);
    });

    // Network status
    const handleOnline = () => {
      setIsOnline(true);
      showToast('Network Restored', 'Re-synchronizing with Firebase RTDB');
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast('Offline Mode Active', 'Operating via local secure cache');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      stopGps();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [currentLiveSession]);

  // 2. Initialize Firebase Auth & RTDB Subscriptions
  useEffect(() => {
    // User profile listener
    const unsubAuth = firebaseService.onAuthChange((u) => {
      if (u) setUser(u);
    });

    // Load contacts
    firebaseService.getContacts().then((cnts) => setContacts(cnts));

    // Emergency sessions subscription
    const unsubEmergencies = firebaseService.subscribeToEmergencySessions((sessions) => {
      setEmergencySessions(sessions);
      const userActive = sessions.find((s) => s.userId === user.userId && s.active);
      if (userActive) {
        setActiveEmergencySession(userActive);
      }
    });

    // Live locations subscription
    const unsubLocations = firebaseService.subscribeToActiveLiveLocations((sessions) => {
      setLiveSessions(sessions);
    });

    return () => {
      unsubAuth();
      unsubEmergencies();
      unsubLocations();
    };
  }, [user.userId]);

  // 3. Safety Timer Interval Worker
  useEffect(() => {
    if (safetyTimerSecondsLeft === null) return;

    if (safetyTimerSecondsLeft <= 0) {
      // Countdown reached 0: Automatically trigger Emergency SOS!
      setSafetyTimerSecondsLeft(null);
      handleTriggerSos('safety_timer');
      deviceService.sendNotification(
        'EMERGENCY: Safe Walk Timer Expired',
        'You did not check in on time. Emergency SOS has been broadcasted!'
      );
      return;
    }

    // Audible tick when 1 minute remaining
    if (safetyTimerSecondsLeft === 60) {
      soundEngine.playBeep(440, 200);
      deviceService.vibrate([200, 100, 200]);
      showToast('Safety Timer Warning', '1 minute remaining to check in safely');
    }

    const interval = setInterval(() => {
      setSafetyTimerSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [safetyTimerSecondsLeft]);

  // Dynamic context-aware safe havens & green routes based on current GPS
  const safeHavens = useMemo(
    () => getNearbySafeHavens(currentPosition.latitude, currentPosition.longitude),
    [Math.round(currentPosition.latitude * 100), Math.round(currentPosition.longitude * 100)]
  );

  const greenRoutes = useMemo(
    () => getNearbyGreenRoutes(currentPosition.latitude, currentPosition.longitude),
    [Math.round(currentPosition.latitude * 100), Math.round(currentPosition.longitude * 100)]
  );

  // Handlers
  const handleTriggerSos = async (triggeredBy: 'sos_button' | 'safety_timer' = 'sos_button') => {
    deviceService.vibrate([300, 100, 300, 100, 500]);
    setIsSosModalOpen(true);

    try {
      const session = await firebaseService.createEmergencySession(
        currentPosition.latitude,
        currentPosition.longitude,
        currentPosition.accuracy,
        triggeredBy
      );
      setActiveEmergencySession(session);
      showToast('Emergency SOS Broadcasted', 'GPS dispatched to Firebase RTDB');
    } catch (e) {
      console.warn('Failed to publish SOS:', e);
    }
  };

  const handleResolveEmergency = async () => {
    if (activeEmergencySession) {
      await firebaseService.resolveEmergencySession(activeEmergencySession.sessionId);
      setActiveEmergencySession(null);
    }
    soundEngine.stopSiren();
    showToast('Emergency Resolved', 'Contacts notified you are safe');
  };

  const handleStartSafetyTimer = (minutes: number) => {
    setSafetyTimerSecondsLeft(minutes * 60);
    showToast(`Safe Walk Active: ${minutes}m`, 'Check in before timer reaches zero');
  };

  const handleStopSafetyTimer = () => {
    setSafetyTimerSecondsLeft(null);
    showToast('Safe Arrival Confirmed', 'Safety check-in timer stopped');
  };

  const handleSaveContact = async (contact: EmergencyContact) => {
    await firebaseService.saveContact(contact);
    const updated = await firebaseService.getContacts();
    setContacts(updated);
  };

  const handleDeleteContact = async (contactId: string) => {
    await firebaseService.deleteContact(contactId);
    const updated = await firebaseService.getContacts();
    setContacts(updated);
    showToast('Guardian Removed', 'Contact updated in RTDB');
  };

  const handleSendTestAlert = (contact: EmergencyContact) => {
    deviceService.vibrate(200);
    deviceService.sendNotification(
      'GreenGuardian Test Alert',
      `Simulated alert test for ${contact.name}`
    );
    // Trigger SMS link
    const smsUrl = deviceService.createEmergencySmsUrl(
      contact.phone,
      `[TEST CHECK] ${user.fullname}`,
      currentPosition
    );
    window.open(smsUrl, '_blank');
    showToast(`Test Dispatch Generated`, `SMS link opened for ${contact.name}`);
  };

  const handleStartSharing = async (destination?: string) => {
    const sessionId = `share_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const session: LiveLocationSession = {
      sessionId,
      userId: user.userId,
      userName: user.fullname,
      latitude: currentPosition.latitude,
      longitude: currentPosition.longitude,
      accuracy: currentPosition.accuracy,
      speed: currentPosition.speed,
      heading: currentPosition.heading,
      batteryLevel,
      updatedAt: Date.now(),
      active: true,
      destinationName: destination,
    };
    await firebaseService.publishLiveLocation(session);
    setCurrentLiveSession(session);
    showToast('Live Location Active', 'Broadcasting coordinates to RTDB');
  };

  const handleStopSharing = async () => {
    if (currentLiveSession) {
      await firebaseService.stopLiveLocation(currentLiveSession.sessionId);
      setCurrentLiveSession(null);
      showToast('Live Location Stopped', 'Session marked inactive');
    }
  };

  const handleStartLiveTrip = (mode: 'walking' | 'cycling' | 'transit', routeName: string) => {
    handleStartSharing(`Navigating: ${routeName} (${mode})`);
    setActiveTab('map');
    showToast(`Safe ${mode.toUpperCase()} Trip Started`, `Route: ${routeName}`);
  };

  const handleNavigateToHaven = (haven: SafeHaven) => {
    const googleNavUrl = `https://www.google.com/maps/dir/?api=1&destination=${haven.latitude},${haven.longitude}`;
    window.open(googleNavUrl, '_blank');
  };

  return (
    <div className="relative min-h-screen bg-slate-100 text-slate-900 flex flex-col justify-between overflow-x-hidden">
      {/* Full-Screen Emergency Strobe Beacon */}
      {isStrobeActive && (
        <div className="fixed inset-0 z-50 animate-strobe flex flex-col items-center justify-between p-6 select-none">
          <div className="bg-black/80 px-4 py-2 rounded-2xl text-white font-bold text-center mt-8">
            <span className="text-sm uppercase tracking-widest text-amber-300">
              🚨 NIGHT STROBE BEACON ACTIVE 🚨
            </span>
          </div>

          <div className="text-center bg-black/80 p-6 rounded-3xl text-white max-w-xs shadow-2xl">
            <Flashlight className="w-12 h-12 text-amber-400 mx-auto mb-2 animate-bounce" />
            <p className="text-base font-black">High-Visibility Light Beacon</p>
            <p className="text-xs text-slate-300 mt-1">
              Hold phone upwards to signal emergency responders or passing pedestrians.
            </p>
          </div>

          <button
            id="strobe-exit-btn"
            onClick={() => setIsStrobeActive(false)}
            className="w-full max-w-xs py-4 rounded-2xl bg-black text-white font-black text-base border-2 border-white shadow-2xl active:scale-95 transition-all mb-8"
          >
            Turn Off Strobe Beacon
          </button>
        </div>
      )}

      {/* Top Android Header */}
      <Header
        user={user}
        isOnline={isOnline}
        isCloudConnected={firebaseService.isConnectedToCloud}
        accuracy={currentPosition.accuracy}
        batteryLevel={batteryLevel}
        isStrobeActive={isStrobeActive}
        onToggleStrobe={() => setIsStrobeActive(!isStrobeActive)}
        safetyTimerSecondsLeft={safetyTimerSecondsLeft}
        onOpenSafetyTimer={() => setIsSafetyTimerModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onOpenProfile={() => setActiveTab('profile')}
        hasActiveEmergency={Boolean(activeEmergencySession)}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((v) => (v === 'mobile' ? 'web' : 'mobile'))}
      />

      {/* Floating Toast notification */}
      {toastMessage && (
        <div className="fixed top-20 left-4 right-4 z-50 max-w-sm mx-auto bg-white border border-slate-200 p-3 rounded-2xl shadow-lg flex items-center gap-2.5 animate-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <div className="text-xs">
            <p className="font-bold text-slate-900">{toastMessage.title}</p>
            {toastMessage.desc && <p className="text-slate-500 text-[11px]">{toastMessage.desc}</p>}
          </div>
        </div>
      )}

      {/* Offline Alert Indicator */}
      <OfflineIndicator />

      {/* Main Tab Content - Adapts dynamically for Mobile and Web layout */}
      <main
        className={`flex-1 w-full mx-auto relative overflow-hidden transition-all duration-300 ${
          viewMode === 'web'
            ? 'max-w-5xl px-3 sm:px-6'
            : 'max-w-md'
        }`}
      >
        {activeTab === 'map' && (
          <MapTab
            currentPosition={currentPosition}
            safeHavens={safeHavens}
            greenRoutes={greenRoutes}
            emergencySessions={emergencySessions}
            liveSessions={liveSessions}
            onTriggerSos={() => handleTriggerSos('sos_button')}
            onNavigateToHaven={handleNavigateToHaven}
          />
        )}

        {activeTab === 'routes' && (
          <GreenMobilityTab
            greenRoutes={greenRoutes}
            onSelectRoute={() => setActiveTab('map')}
            onStartLiveTrip={handleStartLiveTrip}
          />
        )}

        {activeTab === 'contacts' && (
          <ContactsTab
            contacts={contacts}
            currentPosition={currentPosition}
            userName={user.fullname}
            onSaveContact={handleSaveContact}
            onDeleteContact={handleDeleteContact}
            onSendTestAlert={handleSendTestAlert}
          />
        )}

        {activeTab === 'share' && (
          <LiveShareTab
            currentPosition={currentPosition}
            activeSessions={liveSessions}
            currentSession={currentLiveSession}
            batteryLevel={batteryLevel}
            userName={user.fullname}
            onStartSharing={handleStartSharing}
            onStopSharing={handleStopSharing}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileTab
            user={user}
            onUpdateProfile={async (updates) => {
              const updated = await firebaseService.updateUserProfile(updates);
              setUser(updated);
              return updated;
            }}
          />
        )}
      </main>

      {/* Bottom Accessible Android Navigation */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onTriggerSos={() => handleTriggerSos('sos_button')}
        hasActiveEmergency={Boolean(activeEmergencySession)}
        isSharingLive={Boolean(currentLiveSession?.active)}
      />

      {/* Emergency SOS Modal */}
      <EmergencyModal
        isOpen={isSosModalOpen}
        onClose={() => setIsSosModalOpen(false)}
        currentPosition={currentPosition}
        contacts={contacts}
        userName={user.fullname}
        activeSession={activeEmergencySession}
        onResolveEmergency={handleResolveEmergency}
      />

      {/* Safe Walk Timer Modal */}
      <SafetyTimerModal
        isOpen={isSafetyTimerModalOpen}
        onClose={() => setIsSafetyTimerModalOpen(false)}
        secondsLeft={safetyTimerSecondsLeft}
        onStartTimer={handleStartSafetyTimer}
        onStopTimer={handleStopSafetyTimer}
      />

      {/* Settings & Capacitor Build Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        isCloudConnected={firebaseService.isConnectedToCloud}
      />
    </div>
  );
}
