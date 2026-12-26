import React, { useState } from 'react';
import { Clock, ShieldAlert, CheckCircle, Plus, AlertTriangle } from 'lucide-react';

interface SafetyTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  secondsLeft: number | null;
  onStartTimer: (minutes: number) => void;
  onStopTimer: () => void;
}

export const SafetyTimerModal: React.FC<SafetyTimerModalProps> = ({
  isOpen,
  onClose,
  secondsLeft,
  onStartTimer,
  onStopTimer,
}) => {
  const [selectedMinutes, setSelectedMinutes] = useState(15);

  if (!isOpen) return null;

  const isRunning = secondsLeft !== null;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in select-none">
      <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 text-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3.5 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Safe Walk Timer</h3>
              <p className="text-xs text-slate-500">Dead-man's safety check-in</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close safe walk modal"
            className="text-slate-400 hover:text-slate-600 p-1 text-sm font-bold"
          >
            ✕
          </button>
        </div>

        {isRunning ? (
          /* Active Countdown View */
          <div className="text-center py-3">
            <div className="inline-flex items-center justify-center p-6 rounded-full bg-amber-50 border-4 border-amber-300 mb-3 animate-pulse">
              <span className="font-mono text-4xl font-black text-amber-700">
                {formatTime(secondsLeft)}
              </span>
            </div>

            <p className="text-xs text-slate-600 max-w-xs mx-auto mb-5 leading-relaxed">
              If you don't check in before time expires, GreenGuardian triggers Emergency SOS & alerts your primary contacts automatically.
            </p>

            <div className="space-y-2.5">
              <button
                id="timer-arrived-safe-btn"
                onClick={() => {
                  onStopTimer();
                  onClose();
                }}
                className="w-full py-3.5 rounded-xl bg-[#15803d] hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
              >
                <CheckCircle className="w-4 h-4" /> I Have Arrived Safely
              </button>

              <button
                id="timer-add-10m-btn"
                onClick={() => onStartTimer(Math.floor(secondsLeft / 60) + 10)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-200 active:scale-95"
              >
                <Plus className="w-3.5 h-3.5" /> Extend by +10 Minutes
              </button>
            </div>
          </div>
        ) : (
          /* Setup View */
          <div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs text-slate-600 mb-4 flex items-start gap-2.5 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Heading home or walking through an unfamiliar area? Start a countdown. If not dismissed, emergency contacts are alerted with your GPS pin.
              </span>
            </div>

            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">
              Select Trip Duration
            </p>

            <div className="grid grid-cols-4 gap-2 mb-5">
              {[5, 15, 30, 45].map((mins) => (
                <button
                  key={mins}
                  onClick={() => setSelectedMinutes(mins)}
                  className={`py-2.5 rounded-xl text-center border font-bold text-sm transition-all ${
                    selectedMinutes === mins
                      ? 'bg-[#15803d] text-white border-[#15803d] shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>

            <button
              id="timer-start-btn"
              onClick={() => {
                onStartTimer(selectedMinutes);
                onClose();
              }}
              className="w-full py-3.5 rounded-xl bg-[#15803d] hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
            >
              <Clock className="w-4 h-4" /> Start {selectedMinutes}-Minute Safe Walk
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
