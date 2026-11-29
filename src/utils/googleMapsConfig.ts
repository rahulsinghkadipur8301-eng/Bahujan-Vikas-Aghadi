export const DEFAULT_GOOGLE_MAPS_MAP_ID = 'DEMO_MAP_ID';
export const GOOGLE_MAPS_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
export const GOOGLE_MAPS_CONFIG_FAILED_EVENT = 'gmp-map-config-failed';
export const GOOGLE_MAPS_QUOTA_EXCEEDED_EVENT = 'gmp-quota-exceeded';

export type GoogleMapsErrorCategory = 'quota' | 'map_config' | 'auth';

const INVALID_MAP_ID_PLACEHOLDERS = new Set([
  'YOUR_MAP_ID',
  'MAP_ID',
  'UNDEFINED',
  'NULL',
  'NONE'
]);

let sessionMapConfigFailed = false;

export function hasSessionMapConfigFailed(): boolean {
  return sessionMapConfigFailed;
}

export function markSessionMapConfigFailed(): void {
  sessionMapConfigFailed = true;
}

export function resetSessionMapConfigFailed(): void {
  sessionMapConfigFailed = false;
}

/**
 * Resolves a valid Cloud Console Map ID when provided via environment config,
 * or falls back to Google's documented DEMO_MAP_ID required for Advanced Markers (CF9).
 */
export function resolveGoogleMapsMapId(rawMapId?: string | null): string {
  const trimmed = typeof rawMapId === 'string' ? rawMapId.trim() : '';
  if (!trimmed) {
    return DEFAULT_GOOGLE_MAPS_MAP_ID;
  }
  if (INVALID_MAP_ID_PLACEHOLDERS.has(trimmed.toUpperCase())) {
    return DEFAULT_GOOGLE_MAPS_MAP_ID;
  }
  if (/\s/.test(trimmed)) {
    return DEFAULT_GOOGLE_MAPS_MAP_ID;
  }
  return trimmed;
}

/**
 * Classifies runtime Google Maps JavaScript API console errors so the UI can
 * gracefully fall back when mapId configuration, billing/auth, or quota fails.
 */
export function classifyGoogleMapsConsoleError(message: string): GoogleMapsErrorCategory | null {
  if (!message) return null;
  const text = String(message);

  if (text.includes('OverQuotaMapError') || text.includes('QuotaExceededError')) {
    return 'quota';
  }

  if (
    text.includes('Unable to fetch configuration for mapId') ||
    text.includes('without a valid Map ID') ||
    text.includes('ApiProjectMapError') ||
    text.includes('VectorMapNotAvailable')
  ) {
    return 'map_config';
  }

  if (
    text.includes('InvalidKeyMapError') ||
    text.includes('RefererNotAllowedMapError') ||
    text.includes('ApiNotActivatedMapError') ||
    text.includes('ApiTargetBlockedMapError') ||
    text.includes('BillingNotEnabledMapError')
  ) {
    return 'auth';
  }

  return null;
}

/**
 * Gates AdvancedMarker mounting behind map.getMapCapabilities().isAdvancedMarkersAvailable
 * so Google Maps JS API never emits "initialized without a valid Map ID" errors when
 * map configuration is still loading or fails.
 */
export function shouldRenderAdvancedMarkers(state: {
  isMapReady: boolean;
  isAdvancedMarkersAvailable: boolean;
  hasConfigFailure: boolean;
}): boolean {
  return state.isMapReady && state.isAdvancedMarkersAvailable && !state.hasConfigFailure;
}

/**
 * Determines whether the interactive Google Maps embed fallback should replace
 * the JS SDK map canvas.
 */
export function shouldActivateEmbedFallback(state: {
  apiKey: string;
  loadingStatus?: string | null;
  hasConfigFailure: boolean;
}): boolean {
  if (!state.apiKey || !state.apiKey.trim()) {
    return true;
  }
  if (state.hasConfigFailure) {
    return true;
  }
  return state.loadingStatus === 'FAILED' || state.loadingStatus === 'AUTH_FAILURE';
}
