import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHashFromRoute,
  computeSeatPercentage,
  createHistoryReturnEntry,
  filterAndSortOffices,
  filterDossierMedia,
  filterDossierNews,
  filterFutureProposals,
  parseRouteFromHash,
  parseRouteFromLocation,
  resolveLocalizedText,
  validateSuryaAllocations
} from './dossierRules.ts';
import { SURYA_ALLOCATION_DATA } from '../data/dossier/developmentDossier.ts';
import { HISTORICAL_TIMELINE } from '../data/dossier/partyAndHistory.ts';
import { ELECTION_RECORDS, FUTURE_PROPOSALS } from '../data/dossier/visionAndElections.ts';
import { MEDIA_ITEMS, NEWS_ARTICLES } from '../data/dossier/newsMediaLocalities.ts';
import { BVA_HEAD_OFFICE, JANSAMPARK_OFFICES } from '../data/dossier/jansamparkOffices.ts';
import { PRINCIPAL_LEADERS } from '../data/dossier/leadersDossier.ts';
import { CANONICAL_IMAGE_REGISTRY } from '../data/imageRegistry.ts';
import {
  VASAI_VIRAR_DESTINATIONS,
  filterDestinations,
  getDirectionsUrl,
  getNearbyDestinations,
  haversineDistanceKm
} from '../data/destinations.ts';

test('parseRouteFromHash & parseRouteFromLocation handle standard routes, home sub-sections, leader aliases, and return history entries', () => {
  assert.deepEqual(parseRouteFromHash(''), { route: 'home' });
  assert.deepEqual(parseRouteFromHash('#development/surya-water-supply'), {
    route: 'development',
    subTab: 'surya-water-supply'
  });
  assert.deepEqual(parseRouteFromHash('#home-work'), {
    route: 'home',
    sectionId: 'home-work'
  });
  assert.deepEqual(parseRouteFromHash('#kshitij-thakur'), {
    route: 'leadership',
    subTab: 'kshitij-thakur'
  });
  assert.deepEqual(parseRouteFromHash('#/elections'), { route: 'elections', subTab: undefined });
  assert.deepEqual(parseRouteFromHash('#constituencies'), { route: 'elections', subTab: undefined });
  assert.deepEqual(parseRouteFromHash('#unknown-page'), { route: 'home' });
  assert.deepEqual(parseRouteFromLocation('/jansampark-karyalay', ''), {
    route: 'jansampark-karyalay',
    subTab: undefined
  });
  // Removed /appa route safely falls back to home
  assert.deepEqual(parseRouteFromLocation('/appa', ''), {
    route: 'home'
  });
  assert.deepEqual(parseRouteFromLocation('/explore-vasai-virar', ''), {
    route: 'explore',
    subTab: undefined
  });
  assert.deepEqual(parseRouteFromLocation('/', '#offices'), {
    route: 'jansampark-karyalay',
    subTab: undefined
  });
  assert.equal(buildHashFromRoute('jansampark-karyalay'), '/jansampark-karyalay');
  assert.equal(buildHashFromRoute('explore'), '/explore-vasai-virar');
  assert.equal(buildHashFromRoute('development', 'surya-water-supply'), '/#development/surya-water-supply');
  assert.equal(buildHashFromRoute('home', undefined, 'home-work'), '/#home-work');

  const returnEntry = createHistoryReturnEntry({
    currentRoute: 'home',
    originSectionId: 'home-work',
    scrollY: 3420
  });
  assert.deepEqual(returnEntry, {
    route: 'home',
    subTab: undefined,
    returnSectionId: 'home-work',
    scrollY: 3420
  });
});

test('validateSuryaAllocations verifies 170 + 218 + 15 = 403 MLD exact balance', () => {
  const result = validateSuryaAllocations(SURYA_ALLOCATION_DATA);
  assert.equal(result.isBalanced, true);
  assert.equal(result.sumMld, 403);
  assert.equal(result.differenceMld, 0);

  const unbalanced = validateSuryaAllocations({
    totalMld: 403,
    vvcmcMld: 185,
    mbmcMld: 218,
    enRouteVillagesMld: 15
  });
  assert.equal(unbalanced.isBalanced, false);
  assert.equal(unbalanced.differenceMld, -15);
});

test('filterDossierNews filters accurately by category, year, sourceType, and query', () => {
  const electionsOnly = filterDossierNews(NEWS_ARTICLES, { category: 'elections' });
  assert.ok(electionsOnly.length >= 2);
  assert.ok(electionsOnly.every((item) => item.category === 'elections'));

  const year2026 = filterDossierNews(NEWS_ARTICLES, { year: 2026 });
  assert.ok(year2026.length >= 3);
  assert.ok(year2026.every((item) => item.year === 2026));

  const suryaQuery = filterDossierNews(NEWS_ARTICLES, { query: 'MMRDA' });
  assert.ok(suryaQuery.length >= 2);

  const officialOnly = filterDossierNews(NEWS_ARTICLES, { sourceType: 'official-record' });
  assert.ok(officialOnly.length >= 1);
  assert.ok(officialOnly.every((item) => item.sourceType === 'official-record'));
});

test('filterDossierMedia and PRINCIPAL_LEADERS reflect updated Appa/Dada naming & clean Rajesh Patil studio portrait', () => {
  const leadershipPhotos = filterDossierMedia(MEDIA_ITEMS, { category: 'leadership' });
  assert.ok(leadershipPhotos.length >= 1);

  const kshitijItems = filterDossierMedia(MEDIA_ITEMS, { query: 'Kshitij' });
  assert.ok(kshitijItems.length >= 1);

  const hitendra = PRINCIPAL_LEADERS.find((l) => l.id === 'hitendra-thakur');
  const kshitij = PRINCIPAL_LEADERS.find((l) => l.id === 'kshitij-thakur');
  const rajeshLeader = PRINCIPAL_LEADERS.find((l) => l.id === 'rajesh-patil');
  assert.ok(hitendra?.name.en.includes('(Appa)'));
  assert.ok(kshitij?.name.en.includes('(Dada)'));
  assert.equal(rajeshLeader?.portraitSrc, '/rajesh_patil_clean.png');
});

test('filterFutureProposals enforces honest non-completed statuses across proposals', () => {
  const proposed = filterFutureProposals(FUTURE_PROPOSALS, { status: 'proposed' });
  assert.ok(proposed.length >= 3);

  const completed = filterFutureProposals(FUTURE_PROPOSALS, { status: 'completed' });
  assert.equal(completed.length, 0);

  const healthcare = filterFutureProposals(FUTURE_PROPOSALS, { pillar: 'healthcare' });
  assert.equal(healthcare.length, 1);
  assert.equal(healthcare[0].id, 'healthcare-achole-400bed');
});

test('JANSAMPARK_OFFICES directory integrity and filterAndSortOffices search/filter/sort', () => {
  assert.equal(BVA_HEAD_OFFICE.isHeadOffice, true);
  assert.equal(BVA_HEAD_OFFICE.verificationStatus, 'officially_verified');
  assert.equal(JANSAMPARK_OFFICES.length, 17);

  // Never fabricate unconfirmed telephone numbers on listings
  assert.ok(JANSAMPARK_OFFICES.every((o) => !o.publishedPhone));

  // Search by PIN code
  const pin401203 = filterAndSortOffices(JANSAMPARK_OFFICES, { query: '401203' });
  assert.ok(pin401203.length >= 2);
  assert.ok(pin401203.every((o) => o.pinCode === '401203'));

  // Search by Marathi locality
  const marathiQuery = filterAndSortOffices(JANSAMPARK_OFFICES, { query: 'श्रीप्रस्थ' });
  assert.equal(marathiQuery.length, 1);
  assert.equal(marathiQuery[0].id, 'nalasopara-w-sriprastha');

  // Filter by verification state
  const publiclyListed = filterAndSortOffices(JANSAMPARK_OFFICES, {
    verificationStatus: 'publicly_listed'
  });
  assert.ok(publiclyListed.length >= 7);
  assert.ok(publiclyListed.every((o) => o.verificationStatus === 'publicly_listed'));

  // Alphabetical sorting A->Z and Z->A
  const az = filterAndSortOffices(JANSAMPARK_OFFICES, { sortBy: 'az', lang: 'en' });
  const za = filterAndSortOffices(JANSAMPARK_OFFICES, { sortBy: 'za', lang: 'en' });
  assert.equal(az[0].id, za[za.length - 1].id);
});

test('VASAI_VIRAR_DESTINATIONS tourism dataset integrity, filtering, Haversine distance, and conservation honesty', () => {
  assert.ok(VASAI_VIRAR_DESTINATIONS.length >= 47);

  // Unique IDs and zero duplicate imageSrc paths
  const ids = new Set(VASAI_VIRAR_DESTINATIONS.map((d) => d.id));
  assert.equal(ids.size, VASAI_VIRAR_DESTINATIONS.length);
  const photoPaths = VASAI_VIRAR_DESTINATIONS.map((d) => d.imageSrc).filter(Boolean) as string[];
  assert.equal(new Set(photoPaths).size, photoPaths.length);

  // Research-pending entries must NOT invent coordinates
  const pending = VASAI_VIRAR_DESTINATIONS.filter((d) => d.coordinateStatus === 'research-pending');
  assert.ok(pending.length >= 2);
  assert.ok(pending.every((d) => d.lat === undefined && d.lng === undefined));

  // Nearby outside-VVCMC tagging
  const kelva = VASAI_VIRAR_DESTINATIONS.find((d) => d.id === 'kelva-beach');
  assert.equal(kelva?.outsideMunicipalLimits, true);
  const vasaiFort = VASAI_VIRAR_DESTINATIONS.find((d) => d.id === 'vasai-fort')!;
  assert.equal(vasaiFort.outsideMunicipalLimits, false);
  assert.ok(vasaiFort.conservationHistory?.authority.en.includes('Archaeological Survey of India'));

  // Search (Marathi + English) and Category filtering
  const jivdaniMarathi = filterDestinations(VASAI_VIRAR_DESTINATIONS, { query: 'जीवदानी' });
  assert.ok(jivdaniMarathi.length >= 1);
  assert.ok(jivdaniMarathi.some((d) => d.id === 'jivdani-mata-temple'));

  const beaches = filterDestinations(VASAI_VIRAR_DESTINATIONS, { category: 'beaches' });
  assert.ok(beaches.length >= 8);

  const savedOnly = filterDestinations(VASAI_VIRAR_DESTINATIONS, {
    category: 'saved',
    savedIds: ['vasai-fort', 'arnala-fort']
  });
  assert.equal(savedOnly.length, 2);

  // Haversine distance & nearby helper
  const distZero = haversineDistanceKm(19.3304, 72.8152, 19.3304, 72.8152);
  assert.equal(distZero, 0);
  const nearbyFort = getNearbyDestinations(vasaiFort, VASAI_VIRAR_DESTINATIONS, 4);
  assert.equal(nearbyFort.length, 4);
  assert.ok(nearbyFort[0].distanceKm <= nearbyFort[1].distanceKm);
  assert.ok(getDirectionsUrl(vasaiFort).includes('19.3304,72.8152'));
});

test('CANONICAL_IMAGE_REGISTRY has unique assetIds, paths, and placements', () => {
  const assetIds = new Set(CANONICAL_IMAGE_REGISTRY.map((a) => a.assetId));
  const paths = new Set(CANONICAL_IMAGE_REGISTRY.map((a) => a.path));
  const placements = new Set(
    CANONICAL_IMAGE_REGISTRY.map((a) => `${a.assignedSection}::${a.assignedPlacement}`)
  );
  assert.equal(assetIds.size, CANONICAL_IMAGE_REGISTRY.length);
  assert.equal(paths.size, CANONICAL_IMAGE_REGISTRY.length);
  assert.equal(placements.size, CANONICAL_IMAGE_REGISTRY.length);
});

test('computeSeatPercentage calculates accurate municipal & assembly seat shares', () => {
  assert.equal(computeSeatPercentage(71, 115), 61.7);
  assert.equal(computeSeatPercentage(0, 3), 0);
  assert.equal(computeSeatPercentage(3, 3), 100);
  assert.equal(computeSeatPercentage(10, 0), 0);
});

test('resolveLocalizedText returns Marathi, English, or Hindi reliably', () => {
  const sample = { mr: 'मराठी', en: 'English', hi: 'हिंदी' };
  assert.equal(resolveLocalizedText(sample, 'mr'), 'मराठी');
  assert.equal(resolveLocalizedText(sample, 'en'), 'English');
  assert.equal(resolveLocalizedText(sample, 'hi'), 'हिंदी');
});

test('HISTORICAL_TIMELINE & PRINCIPAL_LEADERS omit featured 2024 defeat callouts while Elections archive preserves factual neutral record', () => {
  assert.equal(HISTORICAL_TIMELINE.length, 6);
  assert.equal(
    HISTORICAL_TIMELINE.some((m) => m.id === 'assembly-2024'),
    false
  );
  for (const leader of PRINCIPAL_LEADERS) {
    for (const metric of leader.verifiedMetrics) {
      assert.equal(/lost|defeat|पराभव/i.test(metric.value.en + metric.value.mr), false);
    }
  }
  const archive2024 = ELECTION_RECORDS.find((r) => r.id === 'assembly-2024-maharashtra');
  assert.ok(archive2024);
  assert.equal(archive2024.seatsWon, 0);
  assert.equal(archive2024.totalSeats, 3);
  assert.equal(/all 3 assembly seats lost|historic assembly setback/i.test(archive2024.constituencyOrBody.en + archive2024.summary.en), false);
});
