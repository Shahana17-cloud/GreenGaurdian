export interface UserProfile {
  userId: string;
  fullname: string;
  username: string;
  phone: string;
  email: string;
  avatar?: string;
  createdAt: number;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  primary: boolean;
  relationship?: string;
}

export interface LiveLocationSession {
  sessionId: string;
  userId: string;
  userName: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  speed?: number | null;
  heading?: number | null;
  batteryLevel?: number;
  updatedAt: number;
  active: boolean;
  destinationName?: string;
}

export interface EmergencySession {
  sessionId: string;
  userId: string;
  userName?: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  createdAt: number;
  active: boolean;
  notes?: string;
  triggeredBy?: 'sos_button' | 'safety_timer' | 'fall_detection';
}

export interface SafeHaven {
  id: string;
  name: string;
  category: 'police' | 'hospital' | 'pharmacy' | 'transit_hub' | 'green_station';
  latitude: number;
  longitude: number;
  address: string;
  openHours: string;
  phone?: string;
  verified: boolean;
}

export interface GreenRoute {
  id: string;
  name: string;
  type: 'walking' | 'cycling' | 'transit';
  distanceKm: number;
  durationMin: number;
  safetyScore: number; // 0 - 100
  co2SavedKg: number;
  wellLit: boolean;
  hasCCTV: boolean;
  hasGreenway: boolean;
  coordinates: [number, number][];
}

export type TileLayerType = 'google_hybrid' | 'google_streets' | 'google_satellite' | 'osm' | 'esri_satellite' | 'carto_light';

export type AppTheme = 'default' | 'emerald' | 'ocean' | 'purple';

export type ActiveTab = 'map' | 'routes' | 'contacts' | 'share' | 'profile';
