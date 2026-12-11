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
export const PINNED_CARD_STORAGE_KEY = 'bva_pinned_membership_card_v1';
export const MAX_OFFLINE_CACHED_CARDS = 3;

export interface OfflineCachedMembershipCard extends PublicMembershipCardRecord {
  cachedAt: string;
}

export interface PinnedMembershipCard extends OfflineCachedMembershipCard {
  pinnedAt: string;
}

/**
 * Strips all protected personal PII (DOB, residential address, PIN code, mobile number,
 * internal tokens) and keeps strictly the public card face for offline QR presentation.
 */
export function sanitizeCardForOfflineCache(
  record: SavedMembershipCardRecord,
  cachedAtIso: string = new Date().toISOString(),
  inlinePhotoOverride?: string | null
): OfflineCachedMembershipCard {
  const photoDataUrl =
    typeof inlinePhotoOverride === 'string' && inlinePhotoOverride.startsWith('data:image/')
      ? inlinePhotoOverride
      : record.photoDataUrl;
  return {
    membershipCode: record.membershipCode,
    fullName: record.fullName,
    bloodGroup: record.bloodGroup ?? null,
    stationTown: record.stationTown,
    locality: record.locality,
    cardLanguage: record.cardLanguage,
    photoDataUrl,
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

export function readPinnedMembershipCard(
  storage: StorageLike | null | undefined
): PinnedMembershipCard | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(PINNED_CARD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidOfflineCardEntry(parsed)) return null;
    const rawPinnedAt = (parsed as OfflineCachedMembershipCard & { pinnedAt?: unknown }).pinnedAt;
    const pinnedAt = typeof rawPinnedAt === 'string' ? rawPinnedAt : parsed.cachedAt;
    return { ...parsed, pinnedAt };
  } catch {
    return null;
  }
}

export function savePinnedMembershipCard(
  storage: StorageLike | null | undefined,
  record: SavedMembershipCardRecord,
  options?: { pinnedAtIso?: string; inlinePhotoDataUrl?: string | null }
): PinnedMembershipCard {
  const nowIso = options?.pinnedAtIso ?? new Date().toISOString();
  const base = sanitizeCardForOfflineCache(record, nowIso, options?.inlinePhotoDataUrl);
  const pinned: PinnedMembershipCard = { ...base, pinnedAt: nowIso };
  if (!storage) return pinned;
  try {
    storage.setItem(PINNED_CARD_STORAGE_KEY, JSON.stringify(pinned));
    return pinned;
  } catch {
    try {
      const compact: PinnedMembershipCard = { ...pinned, photoDataUrl: record.photoDataUrl };
      storage.setItem(PINNED_CARD_STORAGE_KEY, JSON.stringify(compact));
      return compact;
    } catch {
      return pinned;
    }
  }
}

export function clearPinnedMembershipCard(storage: StorageLike | null | undefined): void {
  if (!storage) return;
  try {
    storage.removeItem(PINNED_CARD_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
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

export function resolveOfflineSavedCard(
  storage: StorageLike | null | undefined
): OfflineCachedMembershipCard | null {
  return readPinnedMembershipCard(storage) ?? readOfflineCachedCards(storage)[0] ?? null;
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

export interface OfflineSectionCopy {
  membershipTitle: string;
  membershipSubtitle: string;
  membershipCtaDisabled: string;
  scanningTitle: string;
  scanningSubtitle: string;
  pinnedOfflineBanner: string;
  pinnedEmptyOfflineHint: string;
  pinnedChangeOfflineHint: string;
}

export function getOfflineSectionCopy(lang: CardLanguage): OfflineSectionCopy {
  if (lang === 'mr') {
    return {
      membershipTitle: 'सदस्यत्वासाठी इंटरनेटशी जोडा',
      membershipSubtitle:
        'नवीन सदस्य नोंदणी किंवा नवीन कार्ड शोधण्यासाठी इंटरनेट कनेक्शन आवश्यक आहे. तुमचे जतन केलेले कार्ड खाली ऑफलाइन पाहता येते.',
      membershipCtaDisabled: 'सदस्यत्वासाठी इंटरनेटशी जोडा',
      scanningTitle: 'स्कॅनिंगसाठी इंटरनेटशी जोडा',
      scanningSubtitle:
        'QR कोड स्कॅन आणि सदस्य पडताळणीसाठी सक्रिय इंटरनेट कनेक्शन आवश्यक आहे. कृपया मोबाईल डेटा किंवा Wi-Fi सुरू करा.',
      pinnedOfflineBanner: 'ऑफलाइन मोड · तुमचे जतन केलेले कार्ड दिसत आहे',
      pinnedEmptyOfflineHint:
        'तुमचे कार्ड या डिव्हाइसवर कायमचे जतन करण्यासाठी एकदा इंटरनेटशी जोडून सदस्य क्रमांक किंवा मोबाईल क्रमांक टाका.',
      pinnedChangeOfflineHint:
        'ऑफलाइन मोड · जतन केलेले कार्ड बदलण्यासाठी किंवा काढण्यासाठी इंटरनेटशी जोडा व मोबाईल पडताळणी करा.'
    };
  }
  if (lang === 'hi') {
    return {
      membershipTitle: 'सदस्यता के लिए इंटरनेट से जुड़ें',
      membershipSubtitle:
        'नया सदस्य पंजीकरण या नया कार्ड खोजने के लिए इंटरनेट कनेक्शन आवश्यक है। आपका सहेजा गया कार्ड नीचे ऑफ़लाइन दिखाई देता है।',
      membershipCtaDisabled: 'सदस्यता के लिए इंटरनेट से जुड़ें',
      scanningTitle: 'स्कैनिंग के लिए इंटरनेट से जुड़ें',
      scanningSubtitle:
        'QR कोड स्कैन और सदस्य सत्यापन के लिए सक्रिय इंटरनेट कनेक्शन आवश्यक है। कृपया मोबाइल डेटा या Wi-Fi चालू करें।',
      pinnedOfflineBanner: 'ऑफ़लाइन मोड · आपका सहेजा गया कार्ड दिख रहा है',
      pinnedEmptyOfflineHint:
        'अपने कार्ड को इस डिवाइस पर स्थायी रूप से सहेजने के लिए एक बार इंटरनेट से जुड़कर सदस्य क्रमांक या मोबाइल नंबर दर्ज करें।',
      pinnedChangeOfflineHint:
        'ऑफ़लाइन मोड · सहेजा गया कार्ड बदलने या हटाने के लिए इंटरनेट से जुड़ें और मोबाइल सत्यापित करें।'
    };
  }
  return {
    membershipTitle: 'Connect to internet for membership',
    membershipSubtitle:
      'An active internet connection is required to register a new BVA membership or search new records. Your saved card stays visible offline.',
    membershipCtaDisabled: 'Connect to Internet for Membership',
    scanningTitle: 'Connect to internet for scanning',
    scanningSubtitle:
      'Live QR scanning and membership verification require an active internet connection. Please turn on mobile data or Wi-Fi.',
    pinnedOfflineBanner: 'Offline Mode · Showing Your Saved Card',
    pinnedEmptyOfflineHint:
      'Connect to the internet once and enter your Membership Number or 10-digit Mobile Number to fix your card here for offline use.',
    pinnedChangeOfflineHint:
      'Offline Mode · Connect to internet to verify your mobile number and change or remove your saved card.'
  };
}

export type PinnedCardManageAction = 'change' | 'remove';

/**
 * Pure policy gate for managing the fixed "My Saved Card" slot:
 * - Offline: BOTH Change and Remove are strictly blocked.
 * - Online: BOTH Change and Remove require server-side mobile number verification first.
 */
export function resolvePinnedCardActionGate(
  isOnline: boolean,
  _action: PinnedCardManageAction
): { allowed: boolean; requiresMobileVerification: boolean; blockedReason?: 'offline' } {
  if (!isOnline) {
    return {
      allowed: false,
      requiresMobileVerification: true,
      blockedReason: 'offline'
    };
  }
  return {
    allowed: true,
    requiresMobileVerification: true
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
