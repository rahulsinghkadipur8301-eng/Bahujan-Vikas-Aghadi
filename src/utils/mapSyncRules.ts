import { DestinationCategory, haversineDistanceKm } from '../data/destinations.ts';

export interface CategoryPinStyle {
  category: DestinationCategory;
  colorHex: string;
  bgTintHex: string;
  symbolKey: 'temple' | 'beach' | 'fort' | 'nature' | 'waterfall' | 'park' | 'nearby';
  glyph: string;
}

const CATEGORY_PIN_STYLES: Record<DestinationCategory, CategoryPinStyle> = {
  temples: {
    category: 'temples',
    colorHex: '#C2410C',
    bgTintHex: '#FFF7ED',
    symbolKey: 'temple',
    glyph: 'ॐ'
  },
  beaches: {
    category: 'beaches',
    colorHex: '#0284C7',
    bgTintHex: '#F0F9FF',
    symbolKey: 'beach',
    glyph: '≈'
  },
  heritage: {
    category: 'heritage',
    colorHex: '#92400E',
    bgTintHex: '#FEF3C7',
    symbolKey: 'fort',
    glyph: '♜'
  },
  nature: {
    category: 'nature',
    colorHex: '#15803D',
    bgTintHex: '#F0FDF4',
    symbolKey: 'nature',
    glyph: '♣'
  },
  waterfalls: {
    category: 'waterfalls',
    colorHex: '#0F766E',
    bgTintHex: '#F0FDFA',
    symbolKey: 'waterfall',
    glyph: '⇣'
  },
  entertainment: {
    category: 'entertainment',
    colorHex: '#7C3AED',
    bgTintHex: '#F5F3FF',
    symbolKey: 'park',
    glyph: '★'
  },
  nearby: {
    category: 'nearby',
    colorHex: '#B59238',
    bgTintHex: '#FEFCE8',
    symbolKey: 'nearby',
    glyph: '◈'
  }
};

export function getCategoryPinStyle(category: DestinationCategory): CategoryPinStyle {
  return CATEGORY_PIN_STYLES[category] || CATEGORY_PIN_STYLES.heritage;
}

/**
 * Computes smooth Google Maps camera transition duration in ms (420–850ms)
 * scaled by Haversine geographic distance between the previous and next destinations.
 */
export function computeMapTransitionDurationMs(
  from: { lat: number; lng: number } | null,
  to: { lat: number; lng: number }
): number {
  if (!from) return 480;
  const km = haversineDistanceKm(from.lat, from.lng, to.lat, to.lng);
  if (km <= 1) return 420;
  if (km >= 25) return 850;
  const ratio = (km - 1) / (25 - 1);
  return Math.round(420 + ratio * (850 - 420));
}

/**
 * Selects an optimal readable zoom level for the active destination without jarring jumps.
 */
export function computeDestinationZoom(
  category: DestinationCategory,
  outsideMunicipalLimits: boolean
): number {
  if (outsideMunicipalLimits || category === 'nearby') return 13;
  if (category === 'nature' || category === 'beaches') return 14;
  return 15;
}

/**
 * Prevents bidirectional sync feedback loops while programmatic directory scrolling
 * (triggered by clicking a map marker) is animating.
 */
export function shouldIgnoreObserverUpdate(nowMs: number, lockUntilMs: number): boolean {
  return nowMs < lockUntilMs;
}

export interface CardVisibilitySample {
  id: string;
  top: number;
  bottom: number;
  isIntersecting: boolean;
}

/**
 * Deterministically picks the single destination card closest to the editorial reading line
 * inside the active viewport band.
 */
export function pickActiveCardId(
  samples: CardVisibilitySample[],
  readingLineY: number
): string | null {
  const visible = samples.filter((s) => s.isIntersecting);
  if (visible.length === 0) return null;

  let bestId: string | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const s of visible) {
    const center = (s.top + s.bottom) / 2;
    const dist = Math.abs(center - readingLineY);
    if (dist < bestDist) {
      bestDist = dist;
      bestId = s.id;
    }
  }
  return bestId;
}

/**
 * Ease-in-out cubic curve used for smooth coalesced map camera glide.
 */
export function easeInOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
}
