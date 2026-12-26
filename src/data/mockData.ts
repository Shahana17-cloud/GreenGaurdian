import { SafeHaven, GreenRoute } from '../types';

/**
 * Generate context-aware safe havens around a given center latitude/longitude
 */
export function getNearbySafeHavens(centerLat: number, centerLng: number): SafeHaven[] {
  return [
    {
      id: 'haven_police_01',
      name: 'Central District Police Substation',
      category: 'police',
      latitude: centerLat + 0.0038,
      longitude: centerLng + 0.0042,
      address: '420 Civic Center Plaza (24/7 Safe Haven)',
      openHours: '24/7 Monitored',
      phone: '+1 (555) 019-2000',
      verified: true,
    },
    {
      id: 'haven_hospital_02',
      name: 'St. Jude Community Hospital & ER',
      category: 'hospital',
      latitude: centerLat - 0.0041,
      longitude: centerLng - 0.0035,
      address: '780 Health Way (Level 1 Trauma Center)',
      openHours: '24/7 Open ER',
      phone: '+1 (555) 019-3300',
      verified: true,
    },
    {
      id: 'haven_pharmacy_03',
      name: 'Evergreen 24h Pharmacy & Clinic',
      category: 'pharmacy',
      latitude: centerLat + 0.0022,
      longitude: centerLng - 0.0048,
      address: '150 Market Blvd',
      openHours: '24/7 Lit Entry',
      phone: '+1 (555) 019-4455',
      verified: true,
    },
    {
      id: 'haven_transit_04',
      name: 'Greenway Intermodal Transit Hub',
      category: 'transit_hub',
      latitude: centerLat - 0.0029,
      longitude: centerLng + 0.0051,
      address: 'North Station concourse, Security Guard Booth A',
      openHours: '05:00 - 02:00 CCTV Monitored',
      phone: '+1 (555) 019-5566',
      verified: true,
    },
    {
      id: 'haven_green_05',
      name: 'Solar Eco-Charge & Bike Hub',
      category: 'green_station',
      latitude: centerLat + 0.0055,
      longitude: centerLng - 0.0019,
      address: 'Bikeway Park Mile 3, SOS Emergency Call Column',
      openHours: '24/7 Solar Lighted',
      verified: true,
    },
  ];
}

/**
 * Generate context-aware green routes relative to user's position
 */
export function getNearbyGreenRoutes(centerLat: number, centerLng: number): GreenRoute[] {
  return [
    {
      id: 'route_walk_01',
      name: 'Luminous Greenway Safe Corridor',
      type: 'walking',
      distanceKm: 1.8,
      durationMin: 22,
      safetyScore: 98,
      co2SavedKg: 0.45,
      wellLit: true,
      hasCCTV: true,
      hasGreenway: true,
      coordinates: [
        [centerLat, centerLng],
        [centerLat + 0.0015, centerLng + 0.002],
        [centerLat + 0.0032, centerLng + 0.0038],
        [centerLat + 0.0048, centerLng + 0.0055],
      ],
    },
    {
      id: 'route_bike_02',
      name: 'Protected Tree-Canopy Bikeway',
      type: 'cycling',
      distanceKm: 3.4,
      durationMin: 12,
      safetyScore: 94,
      co2SavedKg: 0.95,
      wellLit: true,
      hasCCTV: true,
      hasGreenway: true,
      coordinates: [
        [centerLat, centerLng],
        [centerLat - 0.0018, centerLng + 0.0025],
        [centerLat - 0.0035, centerLng + 0.0045],
        [centerLat - 0.0052, centerLng + 0.007],
      ],
    },
    {
      id: 'route_transit_03',
      name: 'Clean Electric Rapid Line (Bus 44E)',
      type: 'transit',
      distanceKm: 5.2,
      durationMin: 16,
      safetyScore: 91,
      co2SavedKg: 1.6,
      wellLit: true,
      hasCCTV: true,
      hasGreenway: false,
      coordinates: [
        [centerLat, centerLng],
        [centerLat + 0.002, centerLng - 0.003],
        [centerLat + 0.0045, centerLng - 0.006],
        [centerLat + 0.007, centerLng - 0.009],
      ],
    },
  ];
}
