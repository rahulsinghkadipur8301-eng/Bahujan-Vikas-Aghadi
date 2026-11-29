import { BVA_NAGARSEVAKS_2026, NagarsevakRecord } from '../data/dossier/nagarsevaks2026';
import { BVA_HEAD_OFFICE, JANSAMPARK_OFFICES } from '../data/dossier/jansamparkOffices';
import { DEVELOPMENT_PROJECTS } from '../data/dossier/developmentDossier';
import { WARD_GEO_PROFILES, WardGeoProfile } from '../data/dossier/wardProfiles';
import { DevelopmentProjectRecord, JansamparkOfficeRecord, Lang } from '../data/dossier/types';

/** Maximum distance (km) from nearest VVCMC ward centroid to be treated as inside Vasai–Virar */
export const MAX_LOCAL_WARD_DISTANCE_KM = 22;

export interface WardCoordinateMatch {
  ward: WardGeoProfile;
  distanceKm: number;
  isInsideRegion: boolean;
}

export interface NearestOfficeMatch {
  office: JansamparkOfficeRecord;
  distanceKm: number;
}

export interface WardLookupBundle {
  ward: WardGeoProfile;
  nagarsevaks: NagarsevakRecord[];
  isFullSweep: boolean;
  nearestOffice: JansamparkOfficeRecord;
  nearestOfficeDistanceKm: number;
  projects: DevelopmentProjectRecord[];
}

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Pure great-circle Haversine distance in kilometers between two WGS84 coordinates.
 */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return Infinity;
  }
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);
  const a =
    sinHalfLat * sinHalfLat +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * sinHalfLng * sinHalfLng;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return EARTH_RADIUS_KM * c;
}

/**
 * Finds the geographically closest VVCMC Ward profile for any browser GPS lat/lng.
 * Marks `isInsideRegion: false` if user is further than MAX_LOCAL_WARD_DISTANCE_KM away
 * (e.g., visiting from Mumbai/Pune/outside India), while still returning the nearest regional ward.
 */
export function findWardByCoordinates(
  lat: number,
  lng: number,
  profiles: readonly WardGeoProfile[] = WARD_GEO_PROFILES
): WardCoordinateMatch {
  let best = profiles[0];
  let bestDist = Infinity;

  for (let i = 0; i < profiles.length; i++) {
    const candidate = profiles[i];
    const dist = haversineDistanceKm(lat, lng, candidate.lat, candidate.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }

  return {
    ward: best,
    distanceKm: Number(bestDist.toFixed(2)),
    isInsideRegion: bestDist <= MAX_LOCAL_WARD_DISTANCE_KM
  };
}

/**
 * Finds the geographically closest BVA Jansampark Office (including Central Head Office)
 * for any coordinate pair (either user's live GPS or the selected ward's centroid).
 */
export function findNearestJansamparkOffice(
  lat: number,
  lng: number,
  offices: readonly JansamparkOfficeRecord[] = [BVA_HEAD_OFFICE, ...JANSAMPARK_OFFICES]
): NearestOfficeMatch {
  let best = offices[0];
  let bestDist = Infinity;

  for (let i = 0; i < offices.length; i++) {
    const office = offices[i];
    const dist = haversineDistanceKm(lat, lng, office.lat, office.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = office;
    }
  }

  return {
    office: best,
    distanceKm: Number(bestDist.toFixed(2))
  };
}

/**
 * Trilingual smart search across VVCMC wards, localities (MR/EN/HI), PIN codes,
 * zones, seat codes (`24A`), and elected BVA Nagarsevak names.
 */
export function searchWardProfiles(
  rawQuery: string,
  profiles: readonly WardGeoProfile[] = WARD_GEO_PROFILES,
  nagarsevaks: readonly NagarsevakRecord[] = BVA_NAGARSEVAKS_2026
): WardGeoProfile[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [...profiles];

  const cleanWardNum = q.replace(/^(ward|प्रभाग|वार्ड)\s*/i, '').trim();

  // Pre-group nagarsevaks by ward for fast name/seat lookup
  const membersByWard = new Map<number, NagarsevakRecord[]>();
  for (let i = 0; i < nagarsevaks.length; i++) {
    const rec = nagarsevaks[i];
    const arr = membersByWard.get(rec.wardNumber);
    if (arr) arr.push(rec);
    else membersByWard.set(rec.wardNumber, [rec]);
  }

  const scored: Array<{ profile: WardGeoProfile; score: number }> = [];

  for (let i = 0; i < profiles.length; i++) {
    const p = profiles[i];
    let score = 0;

    if (cleanWardNum && String(p.wardNumber) === cleanWardNum) {
      score += 100;
    } else if (`ward ${p.wardNumber}`.includes(q) || `प्रभाग ${p.wardNumber}`.includes(q)) {
      score += 60;
    }

    if (p.pinCodes.some((pin) => pin.includes(q))) {
      score += 80;
    }

    const titleFields = [
      p.areaTitle.en,
      p.areaTitle.mr,
      p.areaTitle.hi,
      p.zone,
      p.zoneLabel.en,
      p.zoneLabel.mr,
      p.zoneLabel.hi,
      p.constituency
    ];
    if (titleFields.some((f) => f.toLowerCase().includes(q))) {
      score += 55;
    }

    for (let j = 0; j < p.localities.length; j++) {
      const loc = p.localities[j];
      const en = loc.en.toLowerCase();
      const mr = loc.mr.toLowerCase();
      const hi = loc.hi.toLowerCase();
      if (en === q || mr === q || hi === q) {
        score += 95;
      } else if (en.startsWith(q) || mr.startsWith(q) || hi.startsWith(q)) {
        score += 75;
      } else if (en.includes(q) || mr.includes(q) || hi.includes(q)) {
        score += 50;
      }
    }

    const members = membersByWard.get(p.wardNumber) || [];
    for (let k = 0; k < members.length; k++) {
      const m = members[k];
      if (
        m.seat.toLowerCase() === q ||
        m.name.toLowerCase().includes(q) ||
        m.localizedName.mr.toLowerCase().includes(q) ||
        m.localizedName.hi.toLowerCase().includes(q)
      ) {
        score += 70;
        break;
      }
    }

    if (score > 0) {
      scored.push({ profile: p, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.profile.wardNumber - b.profile.wardNumber);
  return scored.map((entry) => entry.profile);
}

/**
 * Hydrates a ward number into its full citizen dashboard bundle:
 * ward details, elected BVA Nagarsevaks, full-sweep indicator, nearest Jansampark office,
 * and linked verified local infrastructure projects.
 */
export function resolveWardLookupBundle(
  wardNumber: number,
  options?: {
    referenceLat?: number;
    referenceLng?: number;
  }
): WardLookupBundle | null {
  const ward = WARD_GEO_PROFILES.find((p) => p.wardNumber === wardNumber);
  if (!ward) return null;

  const nagarsevaks = BVA_NAGARSEVAKS_2026.filter((n) => n.wardNumber === wardNumber);
  const refLat =
    typeof options?.referenceLat === 'number' && Number.isFinite(options.referenceLat)
      ? options.referenceLat
      : ward.lat;
  const refLng =
    typeof options?.referenceLng === 'number' && Number.isFinite(options.referenceLng)
      ? options.referenceLng
      : ward.lng;

  const { office, distanceKm } = findNearestJansamparkOffice(refLat, refLng);

  const projectMap = new Map(DEVELOPMENT_PROJECTS.map((p) => [p.id, p]));
  const projects: DevelopmentProjectRecord[] = ward.projectIds
    .map((id) => projectMap.get(id))
    .filter((p): p is DevelopmentProjectRecord => Boolean(p));

  return {
    ward,
    nagarsevaks,
    isFullSweep: nagarsevaks.length >= 4,
    nearestOffice: office,
    nearestOfficeDistanceKm: distanceKm,
    projects
  };
}

/**
 * Formats distance cleanly in Marathi, Hindi, or English.
 */
export function formatDistanceKm(distanceKm: number, lang: Lang): string {
  const safe = Math.max(0, Number.isFinite(distanceKm) ? distanceKm : 0);
  if (safe < 1) {
    const meters = Math.max(50, Math.round((safe * 1000) / 50) * 50);
    if (lang === 'mr') return `~${meters} मीटर`;
    if (lang === 'hi') return `~${meters} मीटर`;
    return `~${meters} m`;
  }
  const rounded = safe >= 10 ? safe.toFixed(0) : safe.toFixed(1);
  if (lang === 'mr') return `~${rounded} किमी`;
  if (lang === 'hi') return `~${rounded} किमी`;
  return `~${rounded} km`;
}

/**
 * Builds clean 2-letter monogram initials for a Nagarsevak profile badge.
 */
export function getNagarsevakInitials(fullName: string): string {
  const cleaned = fullName
    .replace(/\b(Adv\.|Dr\.|Shri|Smt\.)\s*/gi, '')
    .replace(/\([^)]*\)/g, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
