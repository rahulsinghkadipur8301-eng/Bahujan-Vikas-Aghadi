import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_OFFLINE_CACHED_CARDS,
  clearPinnedMembershipCard,
  detectPwaPlatform,
  getOfflineSectionCopy,
  readOfflineCachedCards,
  readPinnedMembershipCard,
  removeCardFromOfflineCache,
  resolveInstallMode,
  resolveOfflineSavedCard,
  resolvePinnedCardActionGate,
  sanitizeCardForOfflineCache,
  saveCardToOfflineCache,
  savePinnedMembershipCard,
  validatePwaManifestSpec,
  type StorageLike
} from './pwaRules';
import type { PersonalMembershipCardRecord } from './membershipRules';

function createMemoryStorage(throwOnSet = false): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => (map.has(key) ? map.get(key)! : null),
    setItem: (key, value) => {
      if (throwOnSet) throw new Error('QuotaExceededError');
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    }
  };
}

function makePersonalCard(code: string): PersonalMembershipCardRecord {
  return {
    membershipCode: code,
    fullName: 'Hitendra Thakur',
    stationTown: 'VIRAR',
    locality: 'VIVA College Road',
    cardLanguage: 'en',
    photoDataUrl: 'data:image/jpeg;base64,abc123',
    issuedAt: '2026-12-01T01:18:00.000Z',
    qrUrl: `https://bahujan-vikas-aghadi.vercel.app/#bva-membership?card=${code}`,
    recordStatus: 'active',
    verificationStatus: 'valid',
    cardVersion: 1,
    accessLevel: 'personal',
    wardJurisdiction: 'VVCMC',
    residentialWardId: 'vvcmc-ward-07',
    residentialWardNumber: 7,
    dateOfBirth: '1961-10-03',
    address: 'Thakur Nivas, Virar West 401303',
    pinCode: '401303'
  };
}

test('detectPwaPlatform detects iOS Safari, iPadOS desktop UA, Android, Desktop, and standalone mode', () => {
  const iphone = detectPwaPlatform({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15',
    isStandaloneMatch: false
  });
  assert.equal(iphone.isIOS, true);
  assert.equal(iphone.isAndroid, false);
  assert.equal(iphone.isInstalled, false);
  assert.equal(iphone.platform, 'ios');

  const ipadDesktopUa = detectPwaPlatform({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
    isStandaloneMatch: false,
    maxTouchPoints: 5
  });
  assert.equal(ipadDesktopUa.isIOS, true);
  assert.equal(ipadDesktopUa.platform, 'ios');

  const android = detectPwaPlatform({
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/125.0.0.0 Mobile',
    isStandaloneMatch: false
  });
  assert.equal(android.isAndroid, true);
  assert.equal(android.isIOS, false);
  assert.equal(android.platform, 'android');

  const installedStandalone = detectPwaPlatform({
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)',
    isStandaloneMatch: true
  });
  assert.equal(installedStandalone.isInstalled, true);
});

test('resolveInstallMode suppresses prompt when installed and prioritizes native prompt over guides', () => {
  assert.equal(
    resolveInstallMode({ isInstalled: true, hasDeferredPrompt: true, isIOS: false, isAndroid: true }),
    'installed'
  );
  assert.equal(
    resolveInstallMode({ isInstalled: false, hasDeferredPrompt: true, isIOS: false, isAndroid: true }),
    'native_prompt'
  );
  assert.equal(
    resolveInstallMode({ isInstalled: false, hasDeferredPrompt: false, isIOS: true, isAndroid: false }),
    'ios_guide'
  );
  assert.equal(
    resolveInstallMode({ isInstalled: false, hasDeferredPrompt: false, isIOS: false, isAndroid: false }),
    'browser_guide'
  );
});

test('sanitizeCardForOfflineCache strips all private personal fields and keeps strictly public card face', () => {
  const personal = makePersonalCard('BVA-1P22N');
  const cached = sanitizeCardForOfflineCache(personal, '2026-12-06T12:00:00.000Z');

  assert.equal(cached.membershipCode, 'BVA-1P22N');
  assert.equal(cached.accessLevel, 'public');
  assert.equal(cached.cachedAt, '2026-12-06T12:00:00.000Z');
  assert.equal('dateOfBirth' in cached, false);
  assert.equal('address' in cached, false);
  assert.equal('pinCode' in cached, false);
  assert.equal('mobileNumber' in cached, false);
});

test('offline card cache enforces deduplication, max capacity, and removal cleanly', () => {
  const storage = createMemoryStorage();
  saveCardToOfflineCache(storage, makePersonalCard('BVA-11111'), '2026-12-06T10:00:00.000Z');
  saveCardToOfflineCache(storage, makePersonalCard('BVA-22222'), '2026-12-06T10:05:00.000Z');
  saveCardToOfflineCache(storage, makePersonalCard('BVA-33333'), '2026-12-06T10:10:00.000Z');
  saveCardToOfflineCache(storage, makePersonalCard('BVA-44444'), '2026-12-06T10:15:00.000Z');

  const stored = readOfflineCachedCards(storage);
  assert.equal(stored.length, MAX_OFFLINE_CACHED_CARDS);
  assert.deepEqual(
    stored.map((c) => c.membershipCode),
    ['BVA-44444', 'BVA-33333', 'BVA-22222']
  );

  // Re-saving an existing code promotes it to front without duplicating
  saveCardToOfflineCache(storage, makePersonalCard('BVA-22222'), '2026-12-06T10:20:00.000Z');
  const promoted = readOfflineCachedCards(storage);
  assert.deepEqual(
    promoted.map((c) => c.membershipCode),
    ['BVA-22222', 'BVA-44444', 'BVA-33333']
  );

  const afterRemove = removeCardFromOfflineCache(storage, 'BVA-44444');
  assert.deepEqual(
    afterRemove.map((c) => c.membershipCode),
    ['BVA-22222', 'BVA-33333']
  );

  // Quota errors never crash
  const quotaStorage = createMemoryStorage(true);
  const res = saveCardToOfflineCache(quotaStorage, makePersonalCard('BVA-99999'));
  assert.equal(res[0].membershipCode, 'BVA-99999');
});

test('validatePwaManifestSpec validates compliant BVA manifest and catches short_name or icon violations', () => {
  const validResult = validatePwaManifestSpec({
    id: '/',
    name: 'Bahujan Vikas Aaghadi (BVA)',
    short_name: 'BVA Official',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    icons: [
      { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  });
  assert.equal(validResult.valid, true);
  assert.deepEqual(validResult.issues, []);

  const invalidResult = validatePwaManifestSpec({
    id: '/',
    name: 'Test',
    short_name: 'Way Too Long Short Name',
    start_url: '/',
    scope: '/',
    display: 'browser',
    icons: [{ src: '/icon.png', sizes: '192x192', purpose: 'any maskable' }]
  });
  assert.equal(invalidResult.valid, false);
  assert.ok(invalidResult.issues.some((i) => i.includes('short_name')));
  assert.ok(invalidResult.issues.some((i) => i.includes('maskable')));
});

test('pinned membership card persists stripped public face with inline offline photo and resolves first offline', () => {
  const storage = createMemoryStorage();
  const personal = makePersonalCard('BVA-1P22N');

  assert.equal(readPinnedMembershipCard(storage), null);
  assert.equal(resolveOfflineSavedCard(storage), null);

  // Cache another card first
  saveCardToOfflineCache(storage, makePersonalCard('BVA-77777'), '2026-12-06T09:00:00.000Z');
  assert.equal(resolveOfflineSavedCard(storage)?.membershipCode, 'BVA-77777');

  // Pinning a card overrides offline resolution priority and keeps inline data URL photo
  const pinned = savePinnedMembershipCard(storage, personal, {
    pinnedAtIso: '2026-12-06T12:30:00.000Z',
    inlinePhotoDataUrl: 'data:image/jpeg;base64,OFFLINE_INLINE_DATA'
  });

  assert.equal(pinned.membershipCode, 'BVA-1P22N');
  assert.equal(pinned.accessLevel, 'public');
  assert.equal(pinned.photoDataUrl, 'data:image/jpeg;base64,OFFLINE_INLINE_DATA');
  assert.equal('dateOfBirth' in pinned, false);
  assert.equal('address' in pinned, false);

  const reloaded = readPinnedMembershipCard(storage);
  assert.equal(reloaded?.membershipCode, 'BVA-1P22N');
  assert.equal(reloaded?.pinnedAt, '2026-12-06T12:30:00.000Z');
  assert.equal(resolveOfflineSavedCard(storage)?.membershipCode, 'BVA-1P22N');

  clearPinnedMembershipCard(storage);
  assert.equal(readPinnedMembershipCard(storage), null);
  assert.equal(resolveOfflineSavedCard(storage)?.membershipCode, 'BVA-77777');
});

test('getOfflineSectionCopy provides clear Connect to internet messaging for membership and scanning across all languages', () => {
  const en = getOfflineSectionCopy('en');
  assert.equal(en.membershipTitle, 'Connect to internet for membership');
  assert.equal(en.scanningTitle, 'Connect to internet for scanning');

  const mr = getOfflineSectionCopy('mr');
  assert.ok(mr.membershipTitle.includes('इंटरनेट'));
  assert.ok(mr.scanningTitle.includes('इंटरनेट'));

  const hi = getOfflineSectionCopy('hi');
  assert.ok(hi.membershipTitle.includes('इंटरनेट'));
  assert.ok(hi.scanningTitle.includes('इंटरनेट'));
});

test('resolvePinnedCardActionGate strictly blocks Change and Remove offline and requires mobile verification online', () => {
  const offlineChange = resolvePinnedCardActionGate(false, 'change');
  assert.equal(offlineChange.allowed, false);
  assert.equal(offlineChange.blockedReason, 'offline');
  assert.equal(offlineChange.requiresMobileVerification, true);

  const offlineRemove = resolvePinnedCardActionGate(false, 'remove');
  assert.equal(offlineRemove.allowed, false);
  assert.equal(offlineRemove.blockedReason, 'offline');
  assert.equal(offlineRemove.requiresMobileVerification, true);

  const onlineChange = resolvePinnedCardActionGate(true, 'change');
  assert.equal(onlineChange.allowed, true);
  assert.equal(onlineChange.requiresMobileVerification, true);
  assert.equal(onlineChange.blockedReason, undefined);

  const onlineRemove = resolvePinnedCardActionGate(true, 'remove');
  assert.equal(onlineRemove.allowed, true);
  assert.equal(onlineRemove.requiresMobileVerification, true);
  assert.equal(onlineRemove.blockedReason, undefined);
});

