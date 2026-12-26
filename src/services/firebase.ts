/**
 * Firebase Authentication & Realtime Database (RTDB) Service
 * Implements strict Realtime Database schemas:
 * - /users/{USER_ID}
 * - /contacts/{USER_ID}/{CONTACT_ID}
 * - /liveLocations/{SESSION_ID}
 * - /emergencySessions/{SESSION_ID}
 *
 * Supports live Firebase projects via config or runtime fallback with BroadcastChannel sync.
 */

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  Auth,
} from 'firebase/auth';
import {
  getDatabase,
  ref,
  set,
  get,
  onValue,
  off,
  push,
  update,
  remove,
  Database,
} from 'firebase/database';
import { UserProfile, EmergencyContact, LiveLocationSession, EmergencySession } from '../types';

export interface FirebaseCustomConfig {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

const STORAGE_KEY_FIREBASE_CONFIG = 'greenguardian_firebase_config';
const STORAGE_KEY_USER = 'greenguardian_current_user';
const STORAGE_KEY_CONTACTS = 'greenguardian_contacts_db';
const STORAGE_KEY_LOCATIONS = 'greenguardian_locations_db';
const STORAGE_KEY_EMERGENCIES = 'greenguardian_emergencies_db';

// Initial sample emergency contacts
const DEFAULT_CONTACTS: EmergencyContact[] = [
  {
    id: 'contact_sarah_01',
    name: 'Sarah Chen (Sister)',
    phone: '+1 (555) 234-5678',
    primary: true,
    relationship: 'Family',
  },
  {
    id: 'contact_marcus_02',
    name: 'Marcus Vance (Roommate)',
    phone: '+1 (555) 876-5432',
    primary: false,
    relationship: 'Roommate',
  },
  {
    id: 'contact_dr_elena_03',
    name: 'Dr. Elena Rostova',
    phone: '+1 (555) 432-1098',
    primary: false,
    relationship: 'Doctor',
  },
];

const DEFAULT_USER: UserProfile = {
  userId: 'usr_gg_demo_0982',
  fullname: 'Shan Roslet',
  username: 'shan_guardian',
  phone: '+1 (555) 901-2244',
  email: 'shan05roslet@gmail.com',
  createdAt: Date.now() - 30 * 86400000,
};

class FirebaseService {
  private app: FirebaseApp | null = null;
  private auth: Auth | null = null;
  private db: Database | null = null;
  private isLiveFirebase = false;

  private currentUser: UserProfile = DEFAULT_USER;
  private authListeners: ((user: UserProfile | null) => void)[] = [];
  private broadcastChannel: BroadcastChannel | null = null;

  constructor() {
    this.initLocalData();
    this.initBroadcastChannel();
    this.attemptFirebaseInit();
  }

  private initBroadcastChannel(): void {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.broadcastChannel = new BroadcastChannel('greenguardian_rtdb_sync');
      } catch {
        // Fallback safely
      }
    }
  }

  private initLocalData(): void {
    if (typeof window === 'undefined') return;

    // Load saved user
    const savedUser = localStorage.getItem(STORAGE_KEY_USER);
    if (savedUser) {
      try {
        this.currentUser = JSON.parse(savedUser);
      } catch {
        this.currentUser = DEFAULT_USER;
      }
    } else {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(DEFAULT_USER));
    }

    // Load contacts
    const savedContacts = localStorage.getItem(STORAGE_KEY_CONTACTS);
    if (!savedContacts) {
      const initialMap: Record<string, Record<string, EmergencyContact>> = {
        [this.currentUser.userId]: {},
      };
      DEFAULT_CONTACTS.forEach((c) => {
        initialMap[this.currentUser.userId][c.id] = c;
      });
      localStorage.setItem(STORAGE_KEY_CONTACTS, JSON.stringify(initialMap));
    }
  }

  public getSavedConfig(): FirebaseCustomConfig | null {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY_FIREBASE_CONFIG);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }
    return null;
  }

  public saveConfig(cfg: FirebaseCustomConfig): boolean {
    try {
      localStorage.setItem(STORAGE_KEY_FIREBASE_CONFIG, JSON.stringify(cfg));
      return this.attemptFirebaseInit(cfg);
    } catch (e) {
      console.error('Error saving firebase config:', e);
      return false;
    }
  }

  public attemptFirebaseInit(customConfig?: FirebaseCustomConfig): boolean {
    const config = customConfig || this.getSavedConfig();
    if (!config || !config.apiKey || !config.databaseURL) {
      this.isLiveFirebase = false;
      return false;
    }

    try {
      if (getApps().length > 0) {
        this.app = getApp();
      } else {
        this.app = initializeApp(config);
      }
      this.auth = getAuth(this.app);
      this.db = getDatabase(this.app);
      this.isLiveFirebase = true;

      // Listen to auth
      onAuthStateChanged(this.auth, (fUser: FirebaseUser | null) => {
        if (fUser) {
          this.fetchUserProfile(fUser.uid).then((prof) => {
            if (prof) {
              this.currentUser = prof;
              this.notifyAuthListeners();
            }
          });
        }
      });
      return true;
    } catch (e) {
      console.warn('Firebase initialization bypassed or failed, using local RTDB engine:', e);
      this.isLiveFirebase = false;
      return false;
    }
  }

  public get isConnectedToCloud(): boolean {
    return this.isLiveFirebase;
  }

  public getCurrentUser(): UserProfile {
    return this.currentUser;
  }

  public onAuthChange(cb: (user: UserProfile | null) => void): () => void {
    this.authListeners.push(cb);
    cb(this.currentUser);
    return () => {
      this.authListeners = this.authListeners.filter((l) => l !== cb);
    };
  }

  private notifyAuthListeners(): void {
    this.authListeners.forEach((cb) => cb(this.currentUser));
  }

  // --- RTDB: users/{USER_ID} ---
  public async updateUserProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    this.currentUser = {
      ...this.currentUser,
      ...updates,
    };
    localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(this.currentUser));

    if (this.isLiveFirebase && this.db) {
      try {
        const userRef = ref(this.db, `users/${this.currentUser.userId}`);
        await update(userRef, {
          fullname: this.currentUser.fullname,
          username: this.currentUser.username,
          phone: this.currentUser.phone,
          email: this.currentUser.email,
        });
      } catch (e) {
        console.warn('Could not sync user to RTDB:', e);
      }
    }
    this.notifyAuthListeners();
    return this.currentUser;
  }

  public async fetchUserProfile(userId: string): Promise<UserProfile | null> {
    if (this.isLiveFirebase && this.db) {
      try {
        const snap = await get(ref(this.db, `users/${userId}`));
        if (snap.exists()) {
          const val = snap.val();
          return {
            userId,
            fullname: val.fullname || 'Guardian Member',
            username: val.username || 'user',
            phone: val.phone || '',
            email: val.email || '',
            createdAt: val.createdAt || Date.now(),
          };
        }
      } catch (e) {
        console.warn('Fetch user profile error:', e);
      }
    }
    return this.currentUser;
  }

  // --- RTDB: contacts/{USER_ID}/{CONTACT_ID} ---
  public async getContacts(): Promise<EmergencyContact[]> {
    if (this.isLiveFirebase && this.db) {
      try {
        const snap = await get(ref(this.db, `contacts/${this.currentUser.userId}`));
        if (snap.exists()) {
          const raw = snap.val();
          return Object.keys(raw).map((cid) => ({
            id: cid,
            name: raw[cid].name,
            phone: raw[cid].phone,
            primary: Boolean(raw[cid].primary),
            relationship: raw[cid].relationship || 'Contact',
          }));
        }
      } catch (e) {
        console.warn('RTDB getContacts error:', e);
      }
    }

    // Local fallback
    const raw = localStorage.getItem(STORAGE_KEY_CONTACTS);
    if (raw) {
      try {
        const map = JSON.parse(raw);
        const userContacts = map[this.currentUser.userId] || {};
        return Object.values(userContacts);
      } catch {
        return DEFAULT_CONTACTS;
      }
    }
    return DEFAULT_CONTACTS;
  }

  public async saveContact(contact: EmergencyContact): Promise<void> {
    // If set as primary, unset other primaries
    const current = await this.getContacts();
    let updated = current.map((c) => (contact.primary ? { ...c, primary: false } : c));
    const exists = updated.some((c) => c.id === contact.id);
    if (exists) {
      updated = updated.map((c) => (c.id === contact.id ? contact : c));
    } else {
      updated.push(contact);
    }

    // Save local
    const raw = localStorage.getItem(STORAGE_KEY_CONTACTS);
    const map = raw ? JSON.parse(raw) : {};
    if (!map[this.currentUser.userId]) {
      map[this.currentUser.userId] = {};
    }
    map[this.currentUser.userId][contact.id] = {
      name: contact.name,
      phone: contact.phone,
      primary: contact.primary,
      relationship: contact.relationship || 'Contact',
    };
    localStorage.setItem(STORAGE_KEY_CONTACTS, JSON.stringify(map));

    // Save to Firebase RTDB if online
    if (this.isLiveFirebase && this.db) {
      try {
        const contactRef = ref(this.db, `contacts/${this.currentUser.userId}/${contact.id}`);
        await set(contactRef, {
          name: contact.name,
          phone: contact.phone,
          primary: contact.primary,
        });
      } catch (e) {
        console.warn('RTDB saveContact error:', e);
      }
    }
  }

  public async deleteContact(contactId: string): Promise<void> {
    const raw = localStorage.getItem(STORAGE_KEY_CONTACTS);
    if (raw) {
      const map = JSON.parse(raw);
      if (map[this.currentUser.userId]?.[contactId]) {
        delete map[this.currentUser.userId][contactId];
        localStorage.setItem(STORAGE_KEY_CONTACTS, JSON.stringify(map));
      }
    }

    if (this.isLiveFirebase && this.db) {
      try {
        const contactRef = ref(this.db, `contacts/${this.currentUser.userId}/${contactId}`);
        await remove(contactRef);
      } catch (e) {
        console.warn('RTDB deleteContact error:', e);
      }
    }
  }

  // --- RTDB: liveLocations/{SESSION_ID} ---
  public async publishLiveLocation(session: LiveLocationSession): Promise<void> {
    // Local storage
    const raw = localStorage.getItem(STORAGE_KEY_LOCATIONS);
    const map = raw ? JSON.parse(raw) : {};
    map[session.sessionId] = session;
    localStorage.setItem(STORAGE_KEY_LOCATIONS, JSON.stringify(map));

    // Broadcast across local browser tabs
    try {
      this.broadcastChannel?.postMessage({
        type: 'LIVE_LOCATION_UPDATE',
        session,
      });
    } catch {
      // ignore
    }

    // Live RTDB
    if (this.isLiveFirebase && this.db) {
      try {
        const locRef = ref(this.db, `liveLocations/${session.sessionId}`);
        await set(locRef, {
          userId: session.userId,
          userName: session.userName,
          latitude: session.latitude,
          longitude: session.longitude,
          accuracy: session.accuracy,
          updatedAt: session.updatedAt,
          active: session.active,
        });
      } catch (e) {
        console.warn('RTDB publishLiveLocation error:', e);
      }
    }
  }

  public async stopLiveLocation(sessionId: string): Promise<void> {
    const raw = localStorage.getItem(STORAGE_KEY_LOCATIONS);
    if (raw) {
      const map = JSON.parse(raw);
      if (map[sessionId]) {
        map[sessionId].active = false;
        localStorage.setItem(STORAGE_KEY_LOCATIONS, JSON.stringify(map));
      }
    }

    if (this.isLiveFirebase && this.db) {
      try {
        const locRef = ref(this.db, `liveLocations/${sessionId}`);
        await update(locRef, { active: false, updatedAt: Date.now() });
      } catch (e) {
        console.warn('RTDB stopLiveLocation error:', e);
      }
    }
  }

  public subscribeToActiveLiveLocations(callback: (sessions: LiveLocationSession[]) => void): () => void {
    if (this.isLiveFirebase && this.db) {
      const locsRef = ref(this.db, 'liveLocations');
      const listener = onValue(locsRef, (snap) => {
        if (snap.exists()) {
          const val = snap.val();
          const list: LiveLocationSession[] = Object.keys(val)
            .map((sid) => ({
              sessionId: sid,
              ...val[sid],
            }))
            .filter((s) => s.active);
          callback(list);
        } else {
          callback([]);
        }
      });
      return () => off(locsRef, 'value', listener);
    }

    // Local subscription polling + BroadcastChannel
    const loadLocal = () => {
      const raw = localStorage.getItem(STORAGE_KEY_LOCATIONS);
      if (raw) {
        try {
          const map = JSON.parse(raw);
          const activeList = (Object.values(map) as LiveLocationSession[]).filter((s) => s.active);
          callback(activeList);
          return;
        } catch {
          // ignore
        }
      }
      callback([]);
    };

    loadLocal();
    const interval = setInterval(loadLocal, 4000);

    const handleBroadcast = (ev: MessageEvent) => {
      if (ev.data?.type === 'LIVE_LOCATION_UPDATE') {
        loadLocal();
      }
    };
    this.broadcastChannel?.addEventListener('message', handleBroadcast);

    return () => {
      clearInterval(interval);
      this.broadcastChannel?.removeEventListener('message', handleBroadcast);
    };
  }

  // --- RTDB: emergencySessions/{SESSION_ID} ---
  public async createEmergencySession(
    latitude: number,
    longitude: number,
    accuracy = 10,
    triggeredBy: 'sos_button' | 'safety_timer' | 'fall_detection' = 'sos_button'
  ): Promise<EmergencySession> {
    const sessionId = `sos_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const session: EmergencySession = {
      sessionId,
      userId: this.currentUser.userId,
      userName: this.currentUser.fullname,
      latitude,
      longitude,
      accuracy,
      createdAt: Date.now(),
      active: true,
      triggeredBy,
    };

    // Save locally
    const raw = localStorage.getItem(STORAGE_KEY_EMERGENCIES);
    const map = raw ? JSON.parse(raw) : {};
    map[sessionId] = session;
    localStorage.setItem(STORAGE_KEY_EMERGENCIES, JSON.stringify(map));

    // Live RTDB exact schema: userId, latitude, longitude, createdAt, active
    if (this.isLiveFirebase && this.db) {
      try {
        const emRef = ref(this.db, `emergencySessions/${sessionId}`);
        await set(emRef, {
          userId: session.userId,
          latitude: session.latitude,
          longitude: session.longitude,
          createdAt: session.createdAt,
          active: session.active,
        });
      } catch (e) {
        console.warn('RTDB createEmergencySession error:', e);
      }
    }

    // Also auto publish to liveLocations for real-time tracking
    await this.publishLiveLocation({
      sessionId: `sos_track_${sessionId}`,
      userId: this.currentUser.userId,
      userName: `[SOS ALERT] ${this.currentUser.fullname}`,
      latitude,
      longitude,
      accuracy,
      updatedAt: Date.now(),
      active: true,
    });

    return session;
  }

  public async resolveEmergencySession(sessionId: string): Promise<void> {
    const raw = localStorage.getItem(STORAGE_KEY_EMERGENCIES);
    if (raw) {
      const map = JSON.parse(raw);
      if (map[sessionId]) {
        map[sessionId].active = false;
        localStorage.setItem(STORAGE_KEY_EMERGENCIES, JSON.stringify(map));
      }
    }

    if (this.isLiveFirebase && this.db) {
      try {
        const emRef = ref(this.db, `emergencySessions/${sessionId}`);
        await update(emRef, { active: false });
      } catch (e) {
        console.warn('RTDB resolveEmergencySession error:', e);
      }
    }

    await this.stopLiveLocation(`sos_track_${sessionId}`);
  }

  public subscribeToEmergencySessions(callback: (sessions: EmergencySession[]) => void): () => void {
    if (this.isLiveFirebase && this.db) {
      const emsRef = ref(this.db, 'emergencySessions');
      const listener = onValue(emsRef, (snap) => {
        if (snap.exists()) {
          const val = snap.val();
          const list: EmergencySession[] = Object.keys(val)
            .map((sid) => ({
              sessionId: sid,
              ...val[sid],
            }))
            .filter((s) => s.active);
          callback(list);
        } else {
          callback([]);
        }
      });
      return () => off(emsRef, 'value', listener);
    }

    const loadLocal = () => {
      const raw = localStorage.getItem(STORAGE_KEY_EMERGENCIES);
      if (raw) {
        try {
          const map = JSON.parse(raw);
          const list = (Object.values(map) as EmergencySession[]).filter((s) => s.active);
          callback(list);
          return;
        } catch {
          // ignore
        }
      }
      callback([]);
    };

    loadLocal();
    const interval = setInterval(loadLocal, 3000);
    return () => clearInterval(interval);
  }
}

export const firebaseService = new FirebaseService();
