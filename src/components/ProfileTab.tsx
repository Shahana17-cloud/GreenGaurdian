import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, AtSign, Calendar, Save, CheckCircle, Palette, Sparkles, ExternalLink } from 'lucide-react';
import { UserProfile, AppTheme } from '../types';

export const PREDEFINED_AVATARS = [
  {
    id: 'eco-leaf',
    title: 'Eco Leaf',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%232E7D32"/><path d="M50 20 C30 35 25 65 50 80 C75 65 70 35 50 20 Z" fill="%2300E676"/><line x1="50" y1="25" x2="50" y2="75" stroke="%231B5E20" stroke-width="4"/></svg>`,
  },
  {
    id: 'safe-shield',
    title: 'Guardian Shield',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%2300695C"/><path d="M50 20 L75 30 V55 C75 70 50 82 50 82 C50 82 25 70 25 55 V30 Z" fill="%2364FFDA"/><path d="M42 50 L48 56 L60 44" stroke="%23004D40" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'ocean-voyager',
    title: 'Ocean Voyager',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%230277BD"/><circle cx="50" cy="40" r="16" fill="%23E1F5FE"/><path d="M25 75 C25 60 40 55 50 55 C60 55 75 60 75 75 Z" fill="%2329B6F6"/></svg>`,
  },
  {
    id: 'night-sentinel',
    title: 'Night Sentinel',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%236A1B9A"/><path d="M60 25 C45 25 35 38 35 50 C35 62 45 75 60 75 C50 72 44 63 44 50 C44 37 50 28 60 25 Z" fill="%23E040FB"/><circle cx="68" cy="35" r="3" fill="%23FFF"/></svg>`,
  },
  {
    id: 'urban-cyclist',
    title: 'Urban Ranger',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%231E293B"/><circle cx="35" cy="65" r="14" stroke="%2338BDF8" stroke-width="4" fill="none"/><circle cx="65" cy="65" r="14" stroke="%2338BDF8" stroke-width="4" fill="none"/><path d="M35 65 L50 65 L60 48 L45 48 Z" fill="none" stroke="%23FFF" stroke-width="3"/></svg>`,
  },
  {
    id: 'sun-walker',
    title: 'Sun Walker',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%23EA580C"/><circle cx="50" cy="50" r="22" fill="%23FEF08A"/><circle cx="50" cy="50" r="14" fill="%23F97316"/></svg>`,
  },
];

interface ProfileTabProps {
  user: UserProfile;
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<UserProfile>;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({ user, onUpdateProfile }) => {
  const [fullname, setFullname] = useState(user.fullname);
  const [username, setUsername] = useState(user.username);
  const [phone, setPhone] = useState(user.phone);
  const [email, setEmail] = useState(user.email);
  const [selectedAvatar, setSelectedAvatar] = useState(user.avatar || PREDEFINED_AVATARS[0].svg);
  const [activeTheme, setActiveTheme] = useState<AppTheme>(
    (localStorage.getItem('selectedTheme') as AppTheme) || 'default'
  );
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('selectedTheme') as AppTheme;
    if (saved) {
      applyTheme(saved);
    }
  }, []);

  const applyTheme = (theme: AppTheme) => {
    document.body.classList.remove('theme-emerald', 'theme-ocean', 'theme-purple');
    if (theme !== 'default') {
      document.body.classList.add(`theme-${theme}`);
    }
    setActiveTheme(theme);
    localStorage.setItem('selectedTheme', theme);
  };

  const handleSelectAvatar = async (svgUrl: string) => {
    setSelectedAvatar(svgUrl);
    try {
      await onUpdateProfile({ avatar: svgUrl });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (e) {
      console.error('Avatar update failed:', e);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateProfile({
        fullname: fullname.trim(),
        username: username.trim(),
        phone: phone.trim(),
        email: email.trim(),
        avatar: selectedAvatar,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (e) {
      console.error('Update profile error:', e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full h-[calc(100vh-135px)] overflow-y-auto px-4 py-3 pb-24 text-slate-800 select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-black tracking-tight text-slate-900 flex items-center gap-2 font-['Outfit']">
            <User className="w-5 h-5 text-emerald-600" />
            Guardian Profile
          </h2>
          <p className="text-xs text-slate-500">
            Synced with RTDB: <span className="font-mono text-emerald-700 font-medium">users/{user.userId}</span>
          </p>
        </div>
      </div>

      {savedSuccess && (
        <div className="mb-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-medium">Profile updated and synchronized to Firebase RTDB!</span>
        </div>
      )}

      {/* Profile Card Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mb-4 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl border-2 border-emerald-600 overflow-hidden bg-slate-50 p-1 flex items-center justify-center shrink-0 shadow-sm">
          <img src={selectedAvatar} alt="Current Avatar" className="w-full h-full object-cover rounded-xl" />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900">{fullname || 'Guardian Member'}</h3>
          <p className="font-mono text-xs text-emerald-700 font-semibold">@{username || 'guardian'}</p>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-400 font-medium">
            <Calendar className="w-3 h-3" />
            <span>Member since {new Date(user.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      {/* Predefined SVG Avatar Picker */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="flex items-center justify-between mb-2.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> Choose Predefined Avatar
          </label>
          <span className="text-[11px] text-slate-400 font-medium">Saved to /users/{user.userId}/avatar</span>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {PREDEFINED_AVATARS.map((av) => (
            <button
              key={av.id}
              type="button"
              onClick={() => handleSelectAvatar(av.svg)}
              title={av.title}
              className={`aspect-square rounded-xl border-2 p-1 transition-all flex items-center justify-center ${
                selectedAvatar === av.svg
                  ? 'border-emerald-600 bg-emerald-50 scale-105 shadow-sm'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300'
              }`}
            >
              <img src={av.svg} alt={av.title} className="w-full h-full rounded-lg" />
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic UI Theme Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm mb-4">
        <div className="flex items-center justify-between mb-2.5">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-emerald-600" /> Dynamic App Color Theme
          </label>
          <span className="text-[11px] text-slate-400 font-medium">Saved to localStorage</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => applyTheme('default')}
            className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
              activeTheme === 'default'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="w-5 h-5 rounded-full bg-[#2E7D32] shrink-0 border border-white shadow-xs"></div>
            <div>
              <div className="text-xs font-bold">Green Guardian</div>
              <div className="text-[10px] text-slate-500 font-normal">Default Eco</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => applyTheme('emerald')}
            className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
              activeTheme === 'emerald'
                ? 'border-[#00695C] bg-teal-50 text-teal-950 font-bold'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="w-5 h-5 rounded-full bg-[#00695C] shrink-0 border border-white shadow-xs"></div>
            <div>
              <div className="text-xs font-bold">Dark Emerald</div>
              <div className="text-[10px] text-slate-500 font-normal">Deep Forest</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => applyTheme('ocean')}
            className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
              activeTheme === 'ocean'
                ? 'border-[#0277BD] bg-sky-50 text-sky-950 font-bold'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="w-5 h-5 rounded-full bg-[#0277BD] shrink-0 border border-white shadow-xs"></div>
            <div>
              <div className="text-xs font-bold">Ocean Blue</div>
              <div className="text-[10px] text-slate-500 font-normal">High Contrast</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => applyTheme('purple')}
            className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
              activeTheme === 'purple'
                ? 'border-[#6A1B9A] bg-purple-50 text-purple-950 font-bold'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <div className="w-5 h-5 rounded-full bg-[#6A1B9A] shrink-0 border border-white shadow-xs"></div>
            <div>
              <div className="text-xs font-bold">Violet Safe</div>
              <div className="text-[10px] text-slate-500 font-normal">Night Glow</div>
            </div>
          </button>
        </div>
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 mb-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-emerald-600" /> Full Legal Name
          </label>
          <input
            type="text"
            required
            value={fullname}
            onChange={(e) => setFullname(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
            <AtSign className="w-3.5 h-3.5 text-emerald-600" /> Username / Call-sign
          </label>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-emerald-600" /> Mobile Phone (with country code)
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-emerald-600" /> Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 rounded-xl bg-[#15803d] hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all mt-3 cursor-pointer"
        >
          <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile Changes'}
        </button>
      </form>

      {/* Standalone Android Hybrid Viewer Link */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 text-xs text-slate-600">
        <div className="font-bold text-slate-800 mb-1 flex items-center justify-between">
          <span>Android Standalone Hybrid Build (/www)</span>
          <a
            href="/www/index.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1"
          >
            Launch <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
        <p className="text-[11px] text-slate-500">
          Built for Acode & Capacitor CLI with <code>capacitor.config.json</code>, pure HTML5/ES6, Leaflet Google Maps Tiles, and Firebase RTDB.
        </p>
      </div>
    </div>
  );
};
