import React, { useState, useEffect } from 'react';
import {
  AlertOctagon,
  Volume2,
  VolumeX,
  Phone,
  MessageSquare,
  Share2,
  ShieldCheck,
  MapPin,
  ExternalLink,
  Flame,
} from 'lucide-react';
import { DevicePosition, deviceService } from '../services/device';
import { soundEngine } from '../services/audio';
import { EmergencyContact, EmergencySession } from '../types';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPosition: DevicePosition;
  contacts: EmergencyContact[];
  userName: string;
  activeSession: EmergencySession | null;
  onResolveEmergency: () => void;
}

export const EmergencyModal: React.FC<EmergencyModalProps> = ({
  isOpen,
  onClose,
  currentPosition,
  contacts,
  userName,
  activeSession,
  onResolveEmergency,
}) => {
  const [countdown, setCountdown] = useState<number | null>(3);
  const [isSirenOn, setIsSirenOn] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  // When opened, start 3-second countdown to allow cancel before dispatch
  useEffect(() => {
    if (!isOpen) {
      setCountdown(3);
      soundEngine.stopSiren();
      return;
    }

    if (countdown !== null && countdown > 0) {
      soundEngine.playBeep(920, 180);
      deviceService.vibrate(180);
      const timer = setTimeout(() => {
        setCountdown((prev) => (prev !== null && prev > 1 ? prev - 1 : null));
      }, 1000);
      return () => clearTimeout(timer);
    } else if (countdown === null) {
      // Countdown expired: Emergency is fully active
      soundEngine.startSiren(0.9);
      setIsSirenOn(true);
      deviceService.vibrate([400, 150, 400, 150, 600]);
    }
  }, [isOpen, countdown]);

  if (!isOpen) return null;

  const primaryContact = contacts.find((c) => c.primary) || contacts[0];
  const googleMapsUrl = `https://www.google.com/maps?q=${currentPosition.latitude},${currentPosition.longitude}`;

  const toggleSiren = () => {
    if (isSirenOn) {
      soundEngine.stopSiren();
      setIsSirenOn(false);
    } else {
      soundEngine.startSiren(0.9);
      setIsSirenOn(true);
    }
  };

  const handleCopyLocation = () => {
    const sosMessage = `🚨 GREEN GUARDIAN EMERGENCY ALERT 🚨\n${userName} needs help right now.\nMy exact real-time GPS location:\n${googleMapsUrl}`;
    navigator.clipboard.writeText(sosMessage);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleResolve = () => {
    soundEngine.stopSiren();
    onResolveEmergency();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-red-950/70 backdrop-blur-md animate-in fade-in select-none">
      {/* Red pulsing border warning */}
      <div className="absolute inset-0 border-4 border-red-500 animate-pulse pointer-events-none" />

      <div className="relative w-full max-w-md bg-white rounded-2xl border border-red-200 shadow-2xl p-6 overflow-y-auto max-h-[92vh] text-slate-800">
        {/* Countdown Abort Phase */}
        {countdown !== null ? (
          <div className="text-center py-5">
            <div className="w-20 h-20 mx-auto rounded-full bg-red-50 border-4 border-red-500 flex items-center justify-center mb-4 shadow-sm">
              <span className="text-4xl font-black font-['Outfit'] text-red-600">{countdown}</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight text-slate-900 mb-1 font-['Outfit']">
              Triggering Emergency SOS...
            </h2>
            <p className="text-sm text-slate-600 max-w-xs mx-auto mb-6 leading-relaxed">
              Broadcasting GPS to Firebase RTDB & alerting emergency contacts. Tap Cancel if false alarm.
            </p>

            <button
              id="sos-abort-btn"
              onClick={onClose}
              className="w-full py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm border border-slate-200 shadow-sm active:scale-95 transition-all"
            >
              Cancel (False Alarm)
            </button>
          </div>
        ) : (
          /* Active Emergency State */
          <div>
            {/* Header Banner */}
            <div className="flex items-center justify-between border-b border-red-100 pb-3.5 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-red-600 text-white animate-pulse shadow-sm">
                  <Flame className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base font-black uppercase tracking-wider text-red-700">
                    Active Emergency SOS
                  </h2>
                  <p className="text-xs text-slate-500">Broadcasted to Firebase Realtime DB</p>
                </div>
              </div>

              {/* Siren Toggle */}
              <button
                id="sos-siren-toggle"
                onClick={toggleSiren}
                aria-label="Toggle siren sound"
                className={`p-2 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-all ${
                  isSirenOn
                    ? 'bg-red-600 text-white border-red-600 animate-pulse shadow-sm'
                    : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {isSirenOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{isSirenOn ? 'Siren ON' : 'Muted'}</span>
              </button>
            </div>

            {/* Live GPS Coordinates Widget */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 mb-4">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                <span className="flex items-center gap-1 font-bold text-emerald-700">
                  <MapPin className="w-3.5 h-3.5" /> Live GPS Coordinates
                </span>
                <span className="font-medium">Accuracy ±{currentPosition.accuracy}m</span>
              </div>
              <div className="font-mono text-xs text-slate-800 bg-white p-2.5 rounded-lg border border-slate-200 flex items-center justify-between">
                <span className="font-semibold">
                  {currentPosition.latitude.toFixed(6)}, {currentPosition.longitude.toFixed(6)}
                </span>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 text-[11px]"
                >
                  Google Maps <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {/* Quick 1-Tap Calling & SMS Dispatch */}
            <div className="space-y-2.5 mb-4">
              {/* Call 911 Direct */}
              <a
                id="sos-call-911-btn"
                href="tel:911"
                className="w-full py-3.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
              >
                <Phone className="w-4 h-4" /> Call 911 Emergency
              </a>

              {/* Direct SMS to Primary Contact */}
              {primaryContact && (
                <div className="grid grid-cols-2 gap-2">
                  <a
                    id="sos-sms-contact-btn"
                    href={deviceService.createEmergencySmsUrl(primaryContact.phone, userName, currentPosition)}
                    className="py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> SMS Primary
                  </a>

                  <a
                    id="sos-whatsapp-contact-btn"
                    href={deviceService.createWhatsAppUrl(primaryContact.phone, userName, currentPosition)}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 px-3 rounded-xl bg-[#15803d] hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
                  >
                    <Share2 className="w-3.5 h-3.5" /> WhatsApp SOS
                  </a>
                </div>
              )}

              {/* Call Primary Contact Direct */}
              {primaryContact && (
                <a
                  id="sos-call-contact-btn"
                  href={deviceService.createPhoneCallUrl(primaryContact.phone)}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 border border-slate-200 active:scale-95 transition-all"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-700" /> Call {primaryContact.name} ({primaryContact.phone})
                </a>
              )}

              {/* Copy GPS Link */}
              <button
                id="sos-copy-link-btn"
                onClick={handleCopyLocation}
                className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium flex items-center justify-center gap-2 border border-slate-200"
              >
                <Share2 className="w-3.5 h-3.5 text-slate-400" />
                {copiedLink ? '✓ Location Copied to Clipboard!' : 'Copy Emergency GPS Link'}
              </button>
            </div>

            {/* Resolve / Safe Button */}
            <button
              id="sos-resolve-safe-btn"
              onClick={handleResolve}
              className="w-full py-3.5 rounded-xl bg-[#15803d] hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
            >
              <ShieldCheck className="w-5 h-5" /> I Am Safe &mdash; Resolve Emergency
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
