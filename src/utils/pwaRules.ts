import type {
  CardLanguage,
  PublicMembershipCardRecord,
  SavedMembershipCardRecord
} from './membershipRules';

export type PwaPlatform = 'ios' | 'android' | 'desktop';
export type PwaInstallMode = 'installed' | 'native_prompt' | 'ios_guide' | 'browser_guide';

export interface PwaPlatformSignals {
  userAgent: string;
  isStandaloneMatch: boolean;
  navigatorStandalone?: boolean;
  maxTouchPoints?: number;
}

export interface PwaPlatformInfo {
  isInstalled: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  platform: PwaPlatform;
}

/**
 * Pure platform & standalone-mode detection for iOS Safari (including iPadOS 13+),
 * Android Chromium, and desktop browsers.
 */
export function detectPwaPlatform(signals: PwaPlatformSignals): PwaPlatformInfo {
  const ua = (signals.userAgent || '').toLowerCase();
  const isInstalled = Boolean(signals.isStandaloneMatch || signals.navigatorStandalone === true);
  const isClassicIOS = /iphone|ipad|ipod/.test(ua);
  const isIPadOSDesktopUA =
    ua.includes('macintosh') && typeof signals.maxTouchPoints === 'number' && signals.maxTouchPoints > 1;
  const isIOS = isClassicIOS || isIPadOSDesktopUA;
  const isAndroid = !isIOS && ua.includes('android');

  const platform: PwaPlatform = isIOS ? 'ios' : isAndroid ? 'android' : 'desktop';
  return { isInstalled, isIOS, isAndroid, platform };
}

/**
 * Determines which installation experience the UI should offer.
 * Suppresses install UI completely when already running in standalone PWA mode.
 */
export function resolveInstallMode(input: {
  isInstalled: boolean;
  hasDeferredPrompt: boolean;
  isIOS: boolean;
  isAndroid: boolean;
}): PwaInstallMode {
  if (input.isInstalled) return 'installed';
  if (input.hasDeferredPrompt) return 'native_prompt';
  if (input.isIOS) return 'ios_guide';
  return 'browser_guide';
}

export const OFFLINE_CARD_STORAGE_KEY = 'bva_offline_membership_cards_v1';
export const MAX_OFFLINE_CACHED_CARDS = 3;

export interface OfflineCachedMembershipCard extends PublicMembershipCardRecord {
  cachedAt: string;
}

/**
 * Strips all protected personal PII (DOB, residential address, PIN code, mobile number,
 * internal tokens) and keeps strictly the public card face for offline QR presentation.
 */
export function sanitizeCardForOfflineCache(
  record: SavedMembershipCardRecord,
  cachedAtIso: string = new Date().toISOString()
): OfflineCachedMembershipCard {
  return {
    membershipCode: record.membershipCode,
    fullName: record.fullName,
    stationTown: record.stationTown,
    locality: record.locality,
    cardLanguage: record.cardLanguage,
    photoDataUrl: record.photoDataUrl,
    issuedAt: record.issuedAt,
    qrUrl: record.qrUrl,
    recordStatus: record.recordStatus,
    verificationStatus: record.verificationStatus,
    cardVersion: record.cardVersion,
    accessLevel: 'public',
    wardJurisdiction: record.wardJurisdiction,
    residentialWardId: record.residentialWardId ?? null,
    residentialWardNumber: record.residentialWardNumber ?? null,
    primaryEnrollmentSource: record.primaryEnrollmentSource,
    cachedAt: cachedAtIso
  };
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function isValidOfflineCardEntry(value: unknown): value is OfflineCachedMembershipCard {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.membershipCode === 'string' &&
    v.membershipCode.trim().length > 0 &&
    typeof v.fullName === 'string' &&
    typeof v.qrUrl === 'string' &&
    v.accessLevel === 'public' &&
    typeof v.cachedAt === 'string'
  );
}

export function readOfflineCachedCards(storage: StorageLike | null | undefined): OfflineCachedMembershipCard[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(OFFLINE_CARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidOfflineCardEntry).slice(0, MAX_OFFLINE_CACHED_CARDS);
  } catch {
    return [];
  }
}

export function saveCardToOfflineCache(
  storage: StorageLike | null | undefined,
  record: SavedMembershipCardRecord,
  cachedAtIso: string = new Date().toISOString()
): OfflineCachedMembershipCard[] {
  const sanitized = sanitizeCardForOfflineCache(record, cachedAtIso);
  if (!storage) return [sanitized];

  const existing = readOfflineCachedCards(storage).filter(
    (entry) => entry.membershipCode !== sanitized.membershipCode
  );
  const next = [sanitized, ...existing].slice(0, MAX_OFFLINE_CACHED_CARDS);

  try {
    storage.setItem(OFFLINE_CARD_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    // Retry storing only the latest card (without oversized photo if quota is tight)
    try {
      const compact = [sanitized];
      storage.setItem(OFFLINE_CARD_STORAGE_KEY, JSON.stringify(compact));
      return compact;
    } catch {
      try {
        const photoFree: OfflineCachedMembershipCard = { ...sanitized, photoDataUrl: '' };
        storage.setItem(OFFLINE_CARD_STORAGE_KEY, JSON.stringify([photoFree]));
        return [photoFree];
      } catch {
        return next;
      }
    }
  }
}

export function removeCardFromOfflineCache(
  storage: StorageLike | null | undefined,
  membershipCode: string
): OfflineCachedMembershipCard[] {
  if (!storage) return [];
  const next = readOfflineCachedCards(storage).filter(
    (entry) => entry.membershipCode !== membershipCode
  );
  try {
    if (next.length === 0) {
      storage.removeItem(OFFLINE_CARD_STORAGE_KEY);
    } else {
      storage.setItem(OFFLINE_CARD_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage errors
  }
  return next;
}

export function getOfflineBadgeLabel(lang: CardLanguage): {
  offlineTitle: string;
  offlineSubtitle: string;
  viewCardCta: string;
} {
  if (lang === 'mr') {
    return {
      offlineTitle: 'ऑफलाइन मोड सक्रिय',
      offlineSubtitle: 'जतन केलेली माहिती व ओळखपत्र उपलब्ध आहे.',
      viewCardCta: 'जतन कार्ड पहा'
    };
  }
  if (lang === 'hi') {
    return {
      offlineTitle: 'ऑफ़लाइन मोड सक्रिय',
      offlineSubtitle: 'सहेजी गई जानकारी और पहचान पत्र उपलब्ध है।',
      viewCardCta: 'सहेजा कार्ड देखें'
    };
  }
  return {
    offlineTitle: 'Offline Mode',
    offlineSubtitle: 'Cached pages and saved card remain available.',
    viewCardCta: 'View Saved Card'
  };
}

export interface ManifestCheckInput {
  id?: string;
  name?: string;
  short_name?: string;
  start_url?: string;
  scope?: string;
  display?: string;
  icons?: Array<{ src: string; sizes: string; type?: string; purpose?: string }>;
}

export function validatePwaManifestSpec(manifest: ManifestCheckInput): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  if (!manifest.id) issues.push('Missing manifest id');
  if (!manifest.name) issues.push('Missing manifest name');
  if (!manifest.short_name) {
    issues.push('Missing manifest short_name');
  } else if (manifest.short_name.length > 12) {
    issues.push(`short_name exceeds 12 characters (${manifest.short_name.length})`);
  }
  if (manifest.start_url !== '/') issues.push('start_url should be "/"');
  if (manifest.scope !== '/') issues.push('scope should be "/"');
  if (manifest.display !== 'standalone') issues.push('display should be "standalone"');

  const icons = manifest.icons || [];
  const has192Any = icons.some(
    (i) => i.sizes === '192x192' && (!i.purpose || i.purpose === 'any')
  );
  const has512Any = icons.some(
    (i) => i.sizes === '512x512' && (!i.purpose || i.purpose === 'any')
  );
  const hasMaskable = icons.some((i) => i.purpose === 'maskable');
  const hasCombinedAnyMaskable = icons.some((i) => i.purpose === 'any maskable');

  if (!has192Any) issues.push('Missing 192x192 any icon');
  if (!has512Any) issues.push('Missing 512x512 any icon');
  if (!hasMaskable) issues.push('Missing dedicated maskable icon');
  if (hasCombinedAnyMaskable) issues.push('Combined "any maskable" purpose is discouraged');

  return { valid: issues.length === 0, issues };
}
