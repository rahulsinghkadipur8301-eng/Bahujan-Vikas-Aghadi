import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeWardSuggestions,
  filterContextualLocalities
} from './wardSuggestionRules';
import { getStaticLocationReferenceBundle } from '../server/wardSeed';

test('contextual locality filtering restricts results to selected Station/Town and supports English, Marathi, aliases, and PINs', () => {
  const bundle = getStaticLocationReferenceBundle();
  assert.ok(bundle.jurisdictions.some((j) => j.jurisdictionId === 'VVCMC'));
  assert.equal(bundle.towns.length, 4);
  assert.ok(bundle.localities.length > 20);
  assert.ok(bundle.wards.length >= 19);

  // Virar filter must return only Virar localities (no Vasai / Nalasopara / Naigaon)
  const virarLocalities = filterContextualLocalities({
    localities: bundle.localities,
    jurisdictionId: 'VVCMC',
    townId: 'VVCMC-VIRAR'
  });
  assert.ok(virarLocalities.length > 0);
  assert.equal(
    virarLocalities.every((loc) => loc.townId === 'VVCMC-VIRAR'),
    true
  );

  // Alias search ("Rustomjee Global City") finds Global City
  const aliasMatch = filterContextualLocalities({
    localities: bundle.localities,
    jurisdictionId: 'VVCMC',
    townId: 'VVCMC-VIRAR',
    query: 'Rustomjee Global'
  });
  assert.ok(aliasMatch.some((loc) => loc.nameEn === 'Global City'));

  // Marathi search ("ग्लोबल सिटी") finds Global City
  const marathiMatch = filterContextualLocalities({
    localities: bundle.localities,
    jurisdictionId: 'VVCMC',
    townId: 'VVCMC-VIRAR',
    query: 'ग्लोबल सिटी'
  });
  assert.ok(marathiMatch.some((loc) => loc.nameEn === 'Global City'));

  // PIN code search ("401303") finds Virar West localities
  const pinMatch = filterContextualLocalities({
    localities: bundle.localities,
    jurisdictionId: 'VVCMC',
    townId: 'VVCMC-VIRAR',
    query: '401303'
  });
  assert.ok(pinMatch.length > 0);
});

test('computeWardSuggestions ranks primary ward first, flags boundary/neighboring wards honestly, and avoids fabricated matches', () => {
  const bundle = getStaticLocationReferenceBundle();
  const globalCity = bundle.localities.find(
    (loc) => loc.townId === 'VVCMC-VIRAR' && loc.nameEn === 'Global City'
  );
  assert.ok(globalCity, 'Expected Global City in VVCMC Virar localities');

  // Exact locality + address + PIN returns strong primary ward at top
  const res = computeWardSuggestions(bundle, {
    jurisdictionId: 'VVCMC',
    townId: 'VVCMC-VIRAR',
    localityId: globalCity.localityId,
    localityText: globalCity.nameEn,
    addressText: 'Wing B, Global City, Virar West',
    pinCode: '401303'
  });
  assert.ok(res.suggestions.length >= 1);
  assert.equal(res.suggestions[0].matchType, 'primary');
  assert.equal(res.suggestions[0].confidence, 'strong');
  assert.ok(res.suggestions[0].wardNumber > 0);
  assert.ok(res.advisoryEn.length > 10);
  assert.ok(res.advisoryMr.length > 10);

  // Completely unrecognized area with no PIN or matching tokens returns honest no_direct_match (never invents a ward)
  const noMatch = computeWardSuggestions(bundle, {
    jurisdictionId: 'VVCMC',
    townId: 'VVCMC-VIRAR',
    localityId: null,
    localityText: 'Unknown Unlisted Hamlet ZZZ',
    addressText: 'Plot 99, Unmapped Creek Path',
    pinCode: ''
  });
  assert.equal(noMatch.status, 'no_direct_match');
  assert.equal(noMatch.suggestions.length, 0);
  assert.ok(noMatch.advisoryEn.includes('select your exact Municipal Ward'));
});
