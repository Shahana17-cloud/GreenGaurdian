import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  Phone,
  MessageSquare,
  Star,
  Trash2,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  Send,
  MapPin,
} from 'lucide-react';
import { EmergencyContact } from '../types';
import { DevicePosition, deviceService } from '../services/device';

interface ContactsTabProps {
  contacts: EmergencyContact[];
  currentPosition: DevicePosition;
  userName: string;
  onSaveContact: (contact: EmergencyContact) => Promise<void>;
  onDeleteContact: (contactId: string) => Promise<void>;
  onSendTestAlert: (contact: EmergencyContact) => void;
}

export const ContactsTab: React.FC<ContactsTabProps> = ({
  contacts,
  currentPosition,
  userName,
  onSaveContact,
  onDeleteContact,
  onSendTestAlert,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('Family');
  const [isPrimary, setIsPrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;

    setSaving(true);
    const newContact: EmergencyContact = {
      id: `cnt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      phone: phone.trim(),
      primary: isPrimary || contacts.length === 0,
      relationship: relationship.trim(),
    };

    try {
      await onSaveContact(newContact);
      setName('');
      setPhone('');
      setIsPrimary(false);
      setShowAddModal(false);
      setStatusMessage('Contact synchronized with Firebase RTDB');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePrimary = async (contact: EmergencyContact) => {
    await onSaveContact({
      ...contact,
      primary: true,
    });
    setStatusMessage(`${contact.name} is now your Primary Guardian`);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  return (
    <div className="w-full h-[calc(100vh-135px)] overflow-y-auto px-4 py-3 pb-24 text-slate-800 select-none">
      {/* Tab Header Banner */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-black tracking-tight text-slate-900 flex items-center gap-2 font-['Outfit']">
            <Users className="w-5 h-5 text-emerald-600" />
            Guardian Contacts
          </h2>
          <p className="text-xs text-slate-500">
            Synced with RTDB: <span className="font-mono text-emerald-700 font-medium">contacts/USER_ID</span>
          </p>
        </div>

        <button
          id="contacts-add-new-btn"
          onClick={() => setShowAddModal(true)}
          className="py-2 px-3.5 rounded-xl bg-[#15803d] hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
        >
          <UserPlus className="w-4 h-4" /> Add Guardian
        </button>
      </div>

      {statusMessage && (
        <div className="mb-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-medium">{statusMessage}</span>
        </div>
      )}

      {/* Info notice */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 text-xs text-slate-600 mb-4 flex items-start gap-2.5 shadow-sm">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-slate-900">How Emergency Dispatch Works</p>
          <p className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
            Your <b>Primary Guardian</b> automatically receives real-time GPS coordinates via SMS, WhatsApp, and Firebase live session push alerts whenever SOS is activated or a Safety Timer expires.
          </p>
        </div>
      </div>

      {/* Contacts List */}
      <div className="space-y-3">
        {contacts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300">
            <AlertCircle className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">No Guardian Contacts Added</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Add at least one trusted friend or family member who can be alerted during an emergency.
            </p>
          </div>
        ) : (
          contacts.map((contact) => (
            <div
              key={contact.id}
              className={`rounded-2xl border p-4 transition-all shadow-sm ${
                contact.primary
                  ? 'bg-white border-2 border-emerald-600 ring-2 ring-emerald-600/10'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{contact.name}</h3>
                    {contact.primary && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <Star className="w-2.5 h-2.5 fill-emerald-600" /> Primary
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-xs text-slate-500 mt-0.5">{contact.phone}</p>
                  {contact.relationship && (
                    <p className="text-[11px] text-slate-400 font-medium">{contact.relationship}</p>
                  )}
                </div>

                {/* Primary star toggle & Delete button */}
                <div className="flex items-center gap-1">
                  {!contact.primary && (
                    <button
                      onClick={() => handleTogglePrimary(contact)}
                      aria-label="Make primary contact"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-slate-100 transition-all"
                      title="Set as Primary Guardian"
                    >
                      <Star className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => onDeleteContact(contact.id)}
                    aria-label="Delete contact"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all"
                    title="Delete contact"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Action Buttons for Android Dial / SMS */}
              <div className="mt-3.5 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {/* 1-Tap Call */}
                <a
                  href={deviceService.createPhoneCallUrl(contact.phone)}
                  className="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-200 active:scale-95 transition-all"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-600" /> Call
                </a>

                {/* Direct Emergency SOS SMS */}
                <a
                  href={deviceService.createEmergencySmsUrl(contact.phone, userName, currentPosition)}
                  className="py-2 px-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center justify-center gap-1.5 border border-red-200 active:scale-95 transition-all"
                  title="Send Emergency SOS with Google Maps Pin"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-red-600" /> SOS SMS
                </a>

                {/* Google Maps Location Share */}
                <a
                  href={deviceService.createLocationShareSmsUrl(contact.phone, currentPosition)}
                  className="py-2 px-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 border border-emerald-200 active:scale-95 transition-all"
                  title="Share current Google Maps Pin"
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Share Pin
                </a>

                {/* Test GPS Alert */}
                <button
                  onClick={() => onSendTestAlert(contact)}
                  className="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-200 active:scale-95 transition-all"
                >
                  <Send className="w-3.5 h-3.5 text-amber-600" /> Test
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Contact Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 p-5 shadow-2xl text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">Add Emergency Guardian</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 text-sm rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Maria Gonzalez"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Phone Number (with country code)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +1 555 123 4567"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Relationship / Role
                </label>
                <select
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-emerald-600 focus:bg-white font-medium"
                >
                  <option value="Family">Family / Parent / Sibling</option>
                  <option value="Partner">Spouse / Partner</option>
                  <option value="Roommate">Roommate / Housemate</option>
                  <option value="Colleague">Work Colleague</option>
                  <option value="Doctor">Medical Professional</option>
                  <option value="Other">Other Trusted Friend</option>
                </select>
              </div>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrimary}
                  onChange={(e) => setIsPrimary(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 rounded cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-700">
                  Set as Primary Guardian (first to receive automated SOS)
                </span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-[#15803d] hover:bg-emerald-700 text-white text-xs font-bold shadow-sm active:scale-95 transition-all mt-2"
              >
                {saving ? 'Saving...' : 'Save Guardian Contact'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
