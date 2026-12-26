/**
 * GreenGuardian - Master Android Hybrid Application
 * Stack: CapacitorJS, ES6+ Vanilla JS, Leaflet.js (Google Maps Tiles), Firebase Auth & RTDB
 */

// ==========================================
// CONFIGURATION & CONSTANTS
// ==========================================
const GPS_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 15000,
  maximumAge: 0
};

// Default Sample Predefined Avatars (SVG Data URLs)
const PREDEFINED_AVATARS = [
  {
    id: 'eco-leaf',
    title: 'Eco Leaf',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%232E7D32"/><path d="M50 20 C30 35 25 65 50 80 C75 65 70 35 50 20 Z" fill="%2300E676"/><line x1="50" y1="25" x2="50" y2="75" stroke="%231B5E20" stroke-width="4"/></svg>`
  },
  {
    id: 'safe-shield',
    title: 'Guardian Shield',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%2300695C"/><path d="M50 20 L75 30 V55 C75 70 50 82 50 82 C50 82 25 70 25 55 V30 Z" fill="%2364FFDA"/><path d="M42 50 L48 56 L60 44" stroke="%23004D40" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`
  },
  {
    id: 'ocean-voyager',
    title: 'Ocean Voyager',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%230277BD"/><circle cx="50" cy="40" r="16" fill="%23E1F5FE"/><path d="M25 75 C25 60 40 55 50 55 C60 55 75 60 75 75 Z" fill="%2329B6F6"/></svg>`
  },
  {
    id: 'night-sentinel',
    title: 'Night Sentinel',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%236A1B9A"/><path d="M60 25 C45 25 35 38 35 50 C35 62 45 75 60 75 C50 72 44 63 44 50 C44 37 50 28 60 25 Z" fill="%23E040FB"/><circle cx="68" cy="35" r="3" fill="%23FFF"/></svg>`
  },
  {
    id: 'urban-cyclist',
    title: 'Urban Ranger',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%231E293B"/><circle cx="35" cy="65" r="14" stroke="%2338BDF8" stroke-width="4" fill="none"/><circle cx="65" cy="65" r="14" stroke="%2338BDF8" stroke-width="4" fill="none"/><path d="M35 65 L50 65 L60 48 L45 48 Z" fill="none" stroke="%23FFF" stroke-width="3"/></svg>`
  },
  {
    id: 'sun-walker',
    title: 'Sun Walker',
    svg: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="%23EA580C"/><circle cx="50" cy="50" r="22" fill="%23FEF08A"/><circle cx="50" cy="50" r="14" fill="%23F97316"/></svg>`
  }
];

// Fallback user state
let currentUser = null;
let currentProfile = {
  fullname: 'Shan Roslet',
  username: 'shan_guardian',
  phone: '+1 (555) 901-2244',
  email: 'shan05roslet@gmail.com',
  avatar: PREDEFINED_AVATARS[0].svg,
  createdAt: Date.now()
};

let userContacts = [
  { id: 'c1', name: 'Sarah Chen (Sister)', phone: '+1 (555) 234-5678', primary: true },
  { id: 'c2', name: 'Marcus Vance (Roommate)', phone: '+1 (555) 876-5432', primary: false }
];

// Map Variables
let map = null;
let userMarker = null;
let accuracyCircle = null;
let googleTileLayer = null;
let activeLayerType = 'hybrid';
let currentLat = 37.7749;
let currentLng = -122.4194;
let currentAcc = 12;

// Live Tracking Variables
let activeSessionId = null;
let liveWatchId = null;
let isTrackingActive = false;

// Firebase References
let auth = null;
let database = null;
let isFirebaseLive = false;

// BroadcastChannel for instant local cross-tab sync
let syncChannel = null;
try {
  syncChannel = new BroadcastChannel('greenguardian_channel');
} catch (e) {
  console.warn('[Sync] BroadcastChannel unavailable');
}

// ==========================================
// 1. SESSION PERSISTENCE & INITIALIZATION
// ==========================================
function initFirebaseApp() {
  try {
    let config = null;
    const saved = localStorage.getItem('greenguardian_firebase_config');
    if (saved) {
      config = JSON.parse(saved);
    }

    if (config && window.firebase && !firebase.apps.length) {
      firebase.initializeApp(config);
    }

    if (window.firebase && firebase.apps.length) {
      auth = firebase.auth();
      database = firebase.database();
      isFirebaseLive = true;

      // Master Requirement: Use LOCAL persistence
      auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
        .then(() => {
          auth.onAuthStateChanged(user => {
            if (user) {
              currentUser = user;
              loadUserProfile();
              loadEmergencyContacts();
              showAppUI();
            } else {
              currentUser = null;
              showAuthUI();
            }
          });
        })
        .catch(err => {
          console.error('[Firebase Persistence Error]', err);
        });
      return;
    }
  } catch (err) {
    console.warn('[Firebase Init Warning] Running in standalone demo fallback mode', err);
  }

  // Fallback demo mode: auto-login
  const savedUser = localStorage.getItem('gg_local_current_user');
  if (savedUser) {
    try {
      currentProfile = JSON.parse(savedUser);
    } catch (e) {}
  }
  showAppUI();
  renderProfileData();
  renderContactsList();
}

function showAppUI() {
  document.getElementById('auth-container').classList.remove('active');
  document.getElementById('header-user-status').innerText = `Protected • ${currentProfile.fullname}`;
  // Invalidate map size once visible
  if (map) setTimeout(() => map.invalidateSize(), 300);
}

function showAuthUI() {
  document.getElementById('auth-container').classList.add('active');
}

// Apply saved theme preference on launch
document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem('selectedTheme');
  if (savedTheme) changeAppTheme(savedTheme);

  initFirebaseApp();
  initMap();
  initPredefinedAvatars();
  startHardwareGpsMonitoring();
});

// ==========================================
// 2. GOOGLE MAPS LEAFLET INTEGRATION
// ==========================================
function getGoogleTileLayer(type) {
  let lyrs = 'y'; // Hybrid default
  if (type === 'streets') lyrs = 'm';
  if (type === 'satellite') lyrs = 's';

  return L.tileLayer(`https://mt{s}.google.com/vt/lyrs=${lyrs}&x={x}&y={y}&z={z}`, {
    maxZoom: 20,
    subdomains: ['0', '1', '2', '3'],
    attribution: '&copy; Google Maps'
  });
}

function initMap() {
  if (map) return;

  googleTileLayer = getGoogleTileLayer('hybrid');

  map = L.map('map-container', {
    center: [currentLat, currentLng],
    zoom: 17,
    layers: [googleTileLayer],
    zoomControl: false
  });

  const userIcon = L.divIcon({
    className: 'user-gps-marker',
    html: '<div class="core-dot"></div><div class="pulse-ring"></div>',
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });

  userMarker = L.marker([currentLat, currentLng], { icon: userIcon }).addTo(map);
  accuracyCircle = L.circle([currentLat, currentLng], {
    radius: currentAcc,
    color: '#1a73e8',
    fillColor: '#1a73e8',
    fillOpacity: 0.15,
    weight: 1.5
  }).addTo(map);

  updateCurrentLocation();
}

function switchMapLayer(type) {
  if (!map) return;
  activeLayerType = type;

  if (googleTileLayer) map.removeLayer(googleTileLayer);
  googleTileLayer = getGoogleTileLayer(type);
  map.addLayer(googleTileLayer);

  document.getElementById('layer-hybrid-btn').classList.toggle('active', type === 'hybrid');
  document.getElementById('layer-streets-btn').classList.toggle('active', type === 'streets');
  document.getElementById('layer-satellite-btn').classList.toggle('active', type === 'satellite');
}

function updateCurrentLocation() {
  if (!navigator.geolocation) {
    alert("Hardware GPS unavailable.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const accuracy = position.coords.accuracy;
      const timestamp = new Date(position.timestamp).toLocaleTimeString();

      currentLat = lat;
      currentLng = lng;
      currentAcc = accuracy;

      // Update Telemetry HUD
      const latEl = document.getElementById('gps-lat');
      const lngEl = document.getElementById('gps-lng');
      const accEl = document.getElementById('gps-acc');
      const timeEl = document.getElementById('gps-time');

      if (latEl) latEl.innerText = lat.toFixed(5);
      if (lngEl) lngEl.innerText = lng.toFixed(5);
      if (accEl) accEl.innerText = accuracy.toFixed(1);
      if (timeEl) timeEl.innerText = timestamp;

      const userLatLng = [lat, lng];
      if (map) {
        if (userMarker) userMarker.setLatLng(userLatLng);
        if (accuracyCircle) {
          accuracyCircle.setLatLng(userLatLng);
          accuracyCircle.setRadius(accuracy);
        }
        map.setView(userLatLng, 17);
        setTimeout(() => map.invalidateSize(), 200);
      }
    },
    err => {
      console.warn("GPS Lock:", err.message);
      const timeEl = document.getElementById('gps-time');
      if (timeEl) timeEl.innerText = 'GPS searching...';
    },
    GPS_OPTIONS
  );
}

function recenterMap() {
  if (map) {
    map.setView([currentLat, currentLng], 17);
    map.invalidateSize();
  }
  updateCurrentLocation();
}

function startHardwareGpsMonitoring() {
  if (!navigator.geolocation) return;

  navigator.geolocation.watchPosition(
    position => {
      currentLat = position.coords.latitude;
      currentLng = position.coords.longitude;
      currentAcc = position.coords.accuracy;

      const latEl = document.getElementById('gps-lat');
      const lngEl = document.getElementById('gps-lng');
      const accEl = document.getElementById('gps-acc');
      const timeEl = document.getElementById('gps-time');

      if (latEl) latEl.innerText = currentLat.toFixed(5);
      if (lngEl) lngEl.innerText = currentLng.toFixed(5);
      if (accEl) accEl.innerText = currentAcc.toFixed(1);
      if (timeEl) timeEl.innerText = new Date().toLocaleTimeString();

      const userLatLng = [currentLat, currentLng];
      if (userMarker) userMarker.setLatLng(userLatLng);
      if (accuracyCircle) {
        accuracyCircle.setLatLng(userLatLng);
        accuracyCircle.setRadius(currentAcc);
      }

      // If active live tracking session is streaming, sync location
      if (isTrackingActive && activeSessionId) {
        streamLiveLocationCoordinates(position);
      }
    },
    err => console.warn('[GPS Watcher]', err.message),
    GPS_OPTIONS
  );
}

// Open current location natively in Google Maps app
function openInGoogleMaps() {
  if (!navigator.geolocation) return alert("GPS unavailable.");

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const url = `https://www.google.com/maps?q=${lat},${lng}`;
      window.open(url, '_system');
    },
    err => alert("GPS Error: " + err.message),
    GPS_OPTIONS
  );
}

// ==========================================
// 3. DIRECT SOS ENGINE (CALL + SMS + GOOGLE MAPS)
// ==========================================
function triggerSOS() {
  if (!navigator.geolocation) {
    alert("GPS unavailable.");
    return;
  }

  // Visual feedback on button
  const sosBtn = document.getElementById('btn-sos-trigger');
  if (sosBtn) {
    sosBtn.style.transform = 'scale(1.15)';
    setTimeout(() => { sosBtn.style.transform = ''; }, 300);
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
      const userName = currentProfile.fullname || 'Guardian User';
      const sosMessage = `🚨 GREEN GUARDIAN EMERGENCY ALERT 🚨\n${userName} needs help right now!\nMy location: ${googleMapsUrl}`;

      // Query primary contact
      let primaryPhone = "";
      const primaryContact = userContacts.find(c => c.primary) || userContacts[0];
      if (primaryContact) primaryPhone = primaryContact.phone;

      // Log to Firebase RTDB under /emergencySessions if connected
      if (isFirebaseLive && database && currentUser) {
        database.ref('emergencySessions').push({
          userId: currentUser.uid,
          userName: userName,
          latitude: lat,
          longitude: lng,
          googleMapsLink: googleMapsUrl,
          createdAt: firebase.database.ServerValue.TIMESTAMP,
          active: true
        });
      }

      // Broadcast alert to local sync channels
      if (syncChannel) {
        syncChannel.postMessage({
          type: 'EMERGENCY_SOS_TRIGGERED',
          payload: { lat, lng, googleMapsUrl, time: Date.now() }
        });
      }

      if (primaryPhone) {
        // 1. Open native SMS client with prefilled coordinates
        window.open(`sms:${primaryPhone}?body=${encodeURIComponent(sosMessage)}`, '_system');
        // 2. Immediately invoke direct Android call dialer
        setTimeout(() => {
          window.open(`tel:${primaryPhone}`, '_system');
        }, 600);
      } else {
        alert("Emergency Alert Active! Add a Primary Contact under Contacts to enable automatic direct dialing.");
        window.open(`sms:?body=${encodeURIComponent(sosMessage)}`, '_system');
      }
    },
    err => {
      alert("GPS Error: " + err.message);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

// Share exact Google Maps pin to emergency contact
function shareLocationToContact(phoneNumber) {
  if (!navigator.geolocation) return alert("GPS unavailable.");

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
      const msg = `GreenGuardian Safety Share: Here is my current location on Google Maps: ${googleMapsUrl}`;

      window.open(`sms:${phoneNumber}?body=${encodeURIComponent(msg)}`, '_system');
    },
    err => alert("GPS Error: " + err.message),
    GPS_OPTIONS
  );
}

// ==========================================
// 4. TRUE LIVE LOCATION SHARING
// ==========================================
function toggleLiveTracking() {
  if (isTrackingActive) {
    stopLiveTracking();
  } else {
    startLiveTracking();
  }
}

function startLiveTracking() {
  activeSessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  isTrackingActive = true;

  const btn = document.getElementById('btn-toggle-tracking');
  const panel = document.getElementById('tracking-active-panel');
  const sessionSpan = document.getElementById('active-session-id');
  const urlInput = document.getElementById('input-tracking-url');

  if (btn) {
    btn.innerText = '🛑 Stop Live Location Stream';
    btn.className = 'btn btn-danger btn-block';
  }
  if (panel) panel.style.display = 'block';
  if (sessionSpan) sessionSpan.innerText = activeSessionId;

  // Build shareable URL (relative or absolute)
  const baseUrl = window.location.href.split('?')[0].replace('index.html', '');
  const trackingUrl = `${baseUrl}live.html?session=${activeSessionId}`;
  if (urlInput) urlInput.value = trackingUrl;

  // Immediate first broadcast
  navigator.geolocation.getCurrentPosition(
    pos => streamLiveLocationCoordinates(pos),
    err => console.warn(err),
    GPS_OPTIONS
  );
}

function stopLiveTracking() {
  isTrackingActive = false;
  const btn = document.getElementById('btn-toggle-tracking');
  const panel = document.getElementById('tracking-active-panel');

  if (btn) {
    btn.innerText = '🚀 Start Live Location Stream';
    btn.className = 'btn btn-primary btn-block';
  }
  if (panel) panel.style.display = 'none';

  if (isFirebaseLive && database && activeSessionId) {
    database.ref(`liveLocations/${activeSessionId}`).update({
      active: false,
      endedAt: firebase.database.ServerValue.TIMESTAMP
    });
  }

  activeSessionId = null;
}

function streamLiveLocationCoordinates(position) {
  if (!activeSessionId) return;

  const lat = position.coords.latitude;
  const lng = position.coords.longitude;
  const acc = position.coords.accuracy;
  const speed = position.coords.speed || 0;
  const heading = position.coords.heading || 0;
  const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

  const payload = {
    sessionId: activeSessionId,
    userId: currentUser ? currentUser.uid : 'usr_local',
    userName: currentProfile.fullname || 'Guardian User',
    latitude: lat,
    longitude: lng,
    googleMapsLink: googleMapsUrl,
    accuracy: acc,
    speed: speed,
    heading: heading,
    updatedAt: Date.now(),
    active: true
  };

  // Sync to Firebase RTDB
  if (isFirebaseLive && database) {
    database.ref(`liveLocations/${activeSessionId}`).set({
      ...payload,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    });
  }

  // Fallback sync to localStorage and BroadcastChannel
  try {
    const raw = localStorage.getItem('greenguardian_locations_db') || '{}';
    const parsed = JSON.parse(raw);
    parsed[activeSessionId] = payload;
    localStorage.setItem('greenguardian_locations_db', JSON.stringify(parsed));
  } catch (e) {}

  if (syncChannel) {
    syncChannel.postMessage({
      type: 'LIVE_LOCATION_UPDATE',
      payload: payload
    });
  }
}

function copyTrackingUrl() {
  const urlInput = document.getElementById('input-tracking-url');
  if (!urlInput) return;
  urlInput.select();
  navigator.clipboard.writeText(urlInput.value)
    .then(() => alert("Live Tracking Link copied! Share with your guardians."))
    .catch(() => alert("Copied to clipboard."));
}

function shareTrackingSms() {
  const urlInput = document.getElementById('input-tracking-url');
  if (!urlInput) return;
  const msg = `GreenGuardian Live Tracking: Follow my real-time journey on Google Maps here: ${urlInput.value}`;
  window.open(`sms:?body=${encodeURIComponent(msg)}`, '_system');
}

function shareTrackingWhatsApp() {
  const urlInput = document.getElementById('input-tracking-url');
  if (!urlInput) return;
  const msg = `🚨 *GreenGuardian Live Location Share*\nFollow my movement in real-time on Google Maps:\n${urlInput.value}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_system');
}

// ==========================================
// 5. THEMES & AVATARS
// ==========================================
function changeAppTheme(themeName) {
  document.body.className = '';
  if (themeName && themeName !== 'default') {
    document.body.classList.add(`theme-${themeName}`);
  }
  localStorage.setItem('selectedTheme', themeName);

  // Update theme card active styles
  const themes = ['default', 'emerald', 'ocean', 'purple'];
  themes.forEach(t => {
    const el = document.getElementById(`theme-btn-${t}`);
    if (el) el.classList.toggle('active', t === (themeName || 'default'));
  });
}

function initPredefinedAvatars() {
  const grid = document.getElementById('predefined-avatars-grid');
  if (!grid) return;

  grid.innerHTML = '';
  PREDEFINED_AVATARS.forEach((av, idx) => {
    const div = document.createElement('div');
    div.className = `avatar-item ${currentProfile.avatar === av.svg ? 'selected' : ''}`;
    div.title = av.title;
    div.innerHTML = `<img src="${av.svg}" alt="${av.title}">`;
    div.onclick = () => selectAvatar(av.svg);
    grid.appendChild(div);
  });

  const currentImg = document.getElementById('current-avatar-img');
  if (currentImg) {
    currentImg.src = currentProfile.avatar || PREDEFINED_AVATARS[0].svg;
  }
}

function selectAvatar(url) {
  currentProfile.avatar = url;
  const currentImg = document.getElementById('current-avatar-img');
  if (currentImg) currentImg.src = url;

  // Highlight in grid
  initPredefinedAvatars();

  if (isFirebaseLive && database && currentUser) {
    database.ref(`users/${currentUser.uid}`).update({ avatar: url })
      .then(() => alert("Avatar updated!"))
      .catch(err => console.error("Avatar update error:", err));
  } else {
    localStorage.setItem('gg_local_current_user', JSON.stringify(currentProfile));
    alert("Avatar updated!");
  }
}

function renderProfileData() {
  const nameEl = document.getElementById('profile-display-name');
  const phoneEl = document.getElementById('profile-display-phone');
  const inputName = document.getElementById('input-profile-name');
  const inputPhone = document.getElementById('input-profile-phone');

  if (nameEl) nameEl.innerText = currentProfile.fullname;
  if (phoneEl) phoneEl.innerText = currentProfile.phone;
  if (inputName) inputName.value = currentProfile.fullname;
  if (inputPhone) inputPhone.value = currentProfile.phone;
}

function saveProfileChanges() {
  const inputName = document.getElementById('input-profile-name').value.trim();
  const inputPhone = document.getElementById('input-profile-phone').value.trim();

  if (!inputName) return alert("Please enter your name.");

  currentProfile.fullname = inputName;
  currentProfile.phone = inputPhone;

  if (isFirebaseLive && database && currentUser) {
    database.ref(`users/${currentUser.uid}`).update({
      fullname: inputName,
      phone: inputPhone
    }).then(() => {
      alert("Profile synchronized to Firebase!");
      renderProfileData();
    });
  } else {
    localStorage.setItem('gg_local_current_user', JSON.stringify(currentProfile));
    alert("Profile saved!");
    renderProfileData();
  }
}

function loadUserProfile() {
  if (!isFirebaseLive || !database || !currentUser) return;

  database.ref(`users/${currentUser.uid}`).once('value', snapshot => {
    const data = snapshot.val();
    if (data) {
      currentProfile = { ...currentProfile, ...data };
      renderProfileData();
      initPredefinedAvatars();
    }
  });
}

// ==========================================
// 6. CONTACTS MANAGEMENT
// ==========================================
function renderContactsList() {
  const list = document.getElementById('contacts-list');
  if (!list) return;

  list.innerHTML = '';
  if (userContacts.length === 0) {
    list.innerHTML = `<div style="text-align:center; padding:20px; color:#64748b; font-size:13px;">No emergency contacts configured yet.</div>`;
    return;
  }

  userContacts.forEach(contact => {
    const card = document.createElement('div');
    card.className = 'contact-item';
    card.innerHTML = `
      <div class="contact-header">
        <span class="contact-name">${contact.name}</span>
        ${contact.primary ? '<span class="contact-badge">★ PRIMARY</span>' : ''}
      </div>
      <div class="contact-phone">${contact.phone}</div>
      <div class="contact-actions">
        <a href="tel:${contact.phone}" class="btn btn-outline">📞 Call</a>
        <button class="btn btn-danger" onclick="sendEmergencySmsTo('${contact.phone}')">🚨 SOS SMS</button>
        <button class="btn btn-outline" onclick="shareLocationToContact('${contact.phone}')">📍 Share Pin</button>
      </div>
    `;
    list.appendChild(card);
  });
}

function sendEmergencySmsTo(phone) {
  navigator.geolocation.getCurrentPosition(
    pos => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const gmapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;
      const msg = `🚨 GREEN GUARDIAN EMERGENCY ALERT 🚨\n${currentProfile.fullname} needs help right now.\nExact GPS location:\n${gmapsUrl}`;
      window.open(`sms:${phone}?body=${encodeURIComponent(msg)}`, '_system');
    },
    () => {
      window.open(`sms:${phone}?body=${encodeURIComponent("🚨 EMERGENCY! Please call me immediately.")}`, '_system');
    },
    GPS_OPTIONS
  );
}

function openAddContactModal() {
  const modal = document.getElementById('modal-add-contact');
  if (modal) modal.showModal();
}

function handleAddContactSubmit(event) {
  event.preventDefault();
  const name = document.getElementById('new-contact-name').value.trim();
  const phone = document.getElementById('new-contact-phone').value.trim();
  const isPrimary = document.getElementById('new-contact-primary').checked;

  if (!name || !phone) return;

  const newContact = {
    id: `c_${Date.now()}`,
    name: name,
    phone: phone,
    primary: isPrimary
  };

  if (isPrimary) {
    userContacts.forEach(c => c.primary = false);
  }

  userContacts.push(newContact);

  if (isFirebaseLive && database && currentUser) {
    database.ref(`contacts/${currentUser.uid}/${newContact.id}`).set(newContact);
  }

  renderContactsList();
  document.getElementById('modal-add-contact').close();
}

function loadEmergencyContacts() {
  if (!isFirebaseLive || !database || !currentUser) return;

  database.ref(`contacts/${currentUser.uid}`).on('value', snapshot => {
    const data = snapshot.val();
    if (data) {
      userContacts = Object.values(data);
      renderContactsList();
    }
  });
}

// ==========================================
// 7. TAB & AUTH SWITCHERS
// ==========================================
function switchTab(tabId) {
  document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const view = document.getElementById(`view-${tabId}`);
  const nav = document.getElementById(`nav-${tabId}`);

  if (view) view.classList.add('active');
  if (nav) nav.classList.add('active');

  if (tabId === 'map' && map) {
    setTimeout(() => {
      map.invalidateSize();
      map.setView([currentLat, currentLng], 17);
    }, 150);
  }
}

function switchAuthMode(mode) {
  const isLogin = mode === 'login';
  document.getElementById('auth-tab-login').classList.toggle('active', isLogin);
  document.getElementById('auth-tab-signup').classList.toggle('active', !isLogin);
  document.getElementById('signup-name-group').style.display = isLogin ? 'none' : 'block';
  document.getElementById('auth-submit-btn').innerText = isLogin ? 'Log In' : 'Sign Up';
}

function handleAuthSubmit(event) {
  event.preventDefault();
  const isLogin = document.getElementById('auth-tab-login').classList.contains('active');
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  const fullname = document.getElementById('auth-fullname').value.trim();

  if (!email || !password) return alert("Please fill in email and password.");

  if (isFirebaseLive && auth) {
    if (isLogin) {
      auth.signInWithEmailAndPassword(email, password)
        .catch(err => alert("Login Error: " + err.message));
    } else {
      auth.createUserWithEmailAndPassword(email, password)
        .then(cred => {
          if (database && cred.user) {
            database.ref(`users/${cred.user.uid}`).set({
              fullname: fullname || 'Guardian User',
              email: email,
              avatar: PREDEFINED_AVATARS[0].svg,
              createdAt: firebase.database.ServerValue.TIMESTAMP
            });
          }
        })
        .catch(err => alert("Sign Up Error: " + err.message));
    }
  } else {
    // Local demo login
    currentProfile.email = email;
    if (fullname) currentProfile.fullname = fullname;
    showAppUI();
    renderProfileData();
  }
}

function quickDemoLogin() {
  showAppUI();
  renderProfileData();
}

function handleLogout() {
  if (isFirebaseLive && auth) {
    auth.signOut();
  } else {
    showAuthUI();
  }
}

// Global Exports
window.triggerSOS = triggerSOS;
window.recenterMap = recenterMap;
window.openInGoogleMaps = openInGoogleMaps;
window.switchMapLayer = switchMapLayer;
window.toggleLiveTracking = toggleLiveTracking;
window.copyTrackingUrl = copyTrackingUrl;
window.shareTrackingSms = shareTrackingSms;
window.shareTrackingWhatsApp = shareTrackingWhatsApp;
window.changeAppTheme = changeAppTheme;
window.selectAvatar = selectAvatar;
window.saveProfileChanges = saveProfileChanges;
window.openAddContactModal = openAddContactModal;
window.handleAddContactSubmit = handleAddContactSubmit;
window.switchTab = switchTab;
window.switchAuthMode = switchAuthMode;
window.handleAuthSubmit = handleAuthSubmit;
window.quickDemoLogin = quickDemoLogin;
window.handleLogout = handleLogout;
window.shareLocationToContact = shareLocationToContact;
