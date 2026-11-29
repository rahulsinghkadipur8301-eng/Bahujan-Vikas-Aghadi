import assert from 'node:assert/strict';
import test from 'node:test';
import { BVA_NAGARSEVAKS_2026 } from '../data/dossier/nagarsevaks2026';
import { DEVELOPMENT_PROJECTS } from '../data/dossier/developmentDossier';
import { WARD_GEO_PROFILES } from '../data/dossier/wardProfiles';
import {
  findNearestJansamparkOffice,
  findWardByCoordinates,
  formatDistanceKm,
  getNagarsevakInitials,
  haversineDistanceKm,
  resolveWardLookupBundle,
  searchWardProfiles
} from './wardLookupMath';

test('WARD_GEO_PROFILES covers all 19 distinct wards in BVA_NAGARSEVAKS_2026 with valid coordinates and project IDs', () => {
  const distinctWards = Array.from(new Set(BVA_NAGARSEVAKS_2026.map((n) => n.wardNumber))).sort(
    (a, b) => a - b
  );
  const profileWards = WARD_GEO_PROFILES.map((p) => p.wardNumber).sort((a, b) => a - b);

  assert.deepEqual(
    profileWards,
    distinctWards,
    'Every distinct ward in BVA_NAGARSEVAKS_2026 must have an exact WardGeoProfile entry'
  );

  const validProjectIds = new Set(DEVELOPMENT_PROJECTS.map((p) => p.id));

  for (const profile of WARD_GEO_PROFILES) {
    assert.ok(
      profile.lat >= 19.3 && profile.lat <= 19.52,
      `Ward ${profile.wardNumber} lat ${profile.lat} must lie inside Vasai–Virar`
    );
    assert.ok(
      profile.lng >= 72.72 && profile.lng <= 72.92,
      `Ward ${profile.wardNumber} lng ${profile.lng} must lie inside Vasai–Virar`
    );
    assert.ok(profile.localities.length >= 4, `Ward ${profile.wardNumber} must list >= 4 localities`);
    assert.ok(profile.projectIds.length >= 3, `Ward ${profile.wardNumber} must map >= 3 projects`);
    for (const pid of profile.projectIds) {
      assert.ok(
        validProjectIds.has(pid),
        `Ward ${profile.wardNumber} references unknown projectId "${pid}"`
      );
    }
  }
});

test('haversineDistanceKm and findWardByCoordinates accurately detect Vasai–Virar wards and out-of-region GPS', () => {
  assert.equal(haversineDistanceKm(19.4559, 72.8013, 19.4559, 72.8013), 0);

  // Virar West to Vasai Fort is ~12.5 km
  const virarToVasai = haversineDistanceKm(19.4559, 72.8013, 19.3425, 72.8118);
  assert.ok(virarToVasai > 11 && virarToVasai < 14, `Expected ~12.6 km, got ${virarToVasai}`);

  // 1. Bolinj Naka, Virar West -> Ward 7
  const bolinj = findWardByCoordinates(19.4526, 72.7946);
  assert.equal(bolinj.ward.wardNumber, 7);
  assert.equal(bolinj.isInsideRegion, true);
  assert.ok(bolinj.distanceKm < 0.5);

  // 2. Evershine City, Vasai West -> Ward 24
  const evershine = findWardByCoordinates(19.387, 72.8332);
  assert.equal(evershine.ward.wardNumber, 24);
  assert.equal(evershine.isInsideRegion, true);

  // 3. Achole Road, Nalasopara East -> Ward 14
  const achole = findWardByCoordinates(19.419, 72.8252);
  assert.equal(achole.ward.wardNumber, 14);
  assert.equal(achole.isInsideRegion, true);

  // 4. Vasai Fort / Sandor -> Ward 27
  const vasaiFort = findWardByCoordinates(19.341, 72.812);
  assert.equal(vasaiFort.ward.wardNumber, 27);
  assert.equal(vasaiFort.isInsideRegion, true);

  // 5. Out-of-region coordinates (New Delhi) -> flags isInsideRegion: false, still resolves closest ward cleanly
  const delhi = findWardByCoordinates(28.6139, 77.209);
  assert.equal(delhi.isInsideRegion, false);
  assert.ok(delhi.distanceKm > 1000);
  assert.ok(delhi.ward.wardNumber > 0);
});

test('searchWardProfiles supports English, Marathi, Hindi localities, PIN codes, ward numbers, and Nagarsevak names', () => {
  // English locality
  const evershine = searchWardProfiles('Evershine City');
  assert.equal(evershine[0]?.wardNumber, 24);

  // Marathi locality (बोलिंज / बोळींज)
  const bolinjMr = searchWardProfiles('बोळींज');
  assert.equal(bolinjMr[0]?.wardNumber, 7);

  // Hindi locality (आचोले)
  const acholeHi = searchWardProfiles('आचोले');
  assert.equal(acholeHi[0]?.wardNumber, 14);

  // Direct ward number
  const ward27 = searchWardProfiles('Ward 27');
  assert.equal(ward27[0]?.wardNumber, 27);

  // PIN code
  const pin401201 = searchWardProfiles('401201');
  assert.equal(pin401201[0]?.wardNumber, 27);

  // Nagarsevak seat code or name
  const bySeat = searchWardProfiles('29C');
  assert.equal(bySeat[0]?.wardNumber, 29);

  const byMemberName = searchWardProfiles('Sadanand');
  assert.equal(byMemberName[0]?.wardNumber, 1);
});

test('resolveWardLookupBundle hydrates Nagarsevaks, nearest Jansampark office, projects, and localized formatting', () => {
  const bundle = resolveWardLookupBundle(24);
  assert.ok(bundle, 'Expected valid Ward 24 bundle');
  assert.equal(bundle.ward.wardNumber, 24);
  assert.equal(bundle.nagarsevaks.length, 4);
  assert.equal(bundle.isFullSweep, true);
  assert.ok(bundle.projects.length >= 3);
  assert.ok(bundle.nearestOffice.id.length > 0);
  assert.ok(bundle.nearestOfficeDistanceKm >= 0);

  // Nearest office near Virar West Head Office should match Head Office or Virar West office within 1 km
  const virarNearest = findNearestJansamparkOffice(19.4559, 72.8013);
  assert.equal(virarNearest.office.id, 'bva-head-office-virar');
  assert.equal(virarNearest.distanceKm, 0);

  assert.equal(formatDistanceKm(0.42, 'en'), '~400 m');
  assert.equal(formatDistanceKm(1.85, 'mr'), '~1.9 किमी');
  assert.equal(formatDistanceKm(12.4, 'hi'), '~12 किमी');
  assert.equal(getNagarsevakInitials('Adv. Asmita Vishal Patil'), 'AP');
  assert.equal(getNagarsevakInitials('Dr. Shubhangi Hemant Patil'), 'SP');
});
