import test from 'node:test';
import assert from 'node:assert/strict';
import { BVA_NAGARSEVAKS_2026 } from '../data/dossier/nagarsevaks2026';
import {
  computeNagarsevakScrollMetrics,
  countFullSweepWards,
  filterNagarsevaks,
  formatLocalizedSeatLabel,
  getDistinctNagarsevakWards,
  getLocalizedNagarsevakName
} from './nagarsevakRules';

test('BVA_NAGARSEVAKS_2026 contains exact 70 sequential unique seat records with trilingual names from 1A to 29C', () => {
  assert.equal(BVA_NAGARSEVAKS_2026.length, 70);
  assert.equal(BVA_NAGARSEVAKS_2026[0].srNo, 1);
  assert.equal(BVA_NAGARSEVAKS_2026[0].seat, '1A');
  assert.equal(BVA_NAGARSEVAKS_2026[0].name, 'Jayant Shankar Baswant');
  assert.equal(BVA_NAGARSEVAKS_2026[69].srNo, 70);
  assert.equal(BVA_NAGARSEVAKS_2026[69].seat, '29C');
  assert.equal(BVA_NAGARSEVAKS_2026[69].name, 'Afif Jamil Ahmed Sheikh');

  const seatSet = new Set(BVA_NAGARSEVAKS_2026.map((r) => r.seat));
  assert.equal(seatSet.size, 70);

  for (let i = 0; i < BVA_NAGARSEVAKS_2026.length; i++) {
    const rec = BVA_NAGARSEVAKS_2026[i];
    assert.equal(rec.srNo, i + 1);
    assert.ok(rec.localizedName.en.trim().length > 2);
    assert.ok(rec.localizedName.mr.trim().length > 2);
    assert.ok(rec.localizedName.hi.trim().length > 2);
  }
});

test('getDistinctNagarsevakWards, localization helpers & filterNagarsevaks work across English, Marathi, and Hindi', () => {
  const wards = getDistinctNagarsevakWards(BVA_NAGARSEVAKS_2026);
  assert.deepEqual(wards, [1, 3, 4, 6, 7, 8, 9, 12, 13, 14, 19, 20, 21, 24, 25, 26, 27, 28, 29]);
  assert.equal(countFullSweepWards(BVA_NAGARSEVAKS_2026), 15);

  const first = BVA_NAGARSEVAKS_2026[0];
  assert.equal(getLocalizedNagarsevakName(first, 'en'), 'Jayant Shankar Baswant');
  assert.equal(getLocalizedNagarsevakName(first, 'mr'), 'जयंत शंकर बसवंत');
  assert.equal(getLocalizedNagarsevakName(first, 'hi'), 'जयंत शंकर बसवंत');
  assert.equal(formatLocalizedSeatLabel(first, 'mr'), 'प्रभाग 1 · जागा अ');
  assert.equal(formatLocalizedSeatLabel(first, 'hi'), 'प्रभाग 1 · सीट A');
  assert.equal(formatLocalizedSeatLabel(first, 'en'), 'Ward 1 · Seat A');

  // Filter by ward
  const ward1 = filterNagarsevaks(BVA_NAGARSEVAKS_2026, { ward: 1 });
  assert.equal(ward1.length, 4);

  // Search by English name, Devanagari name, seat, and Sr. No.
  const byEnName = filterNagarsevaks(BVA_NAGARSEVAKS_2026, { query: 'Sadanand' });
  assert.equal(byEnName.length, 2); // 1D and 20A

  const byMrName = filterNagarsevaks(BVA_NAGARSEVAKS_2026, { query: 'अफीफ' });
  assert.equal(byMrName.length, 1);
  assert.equal(byMrName[0].seat, '29C');

  const bySeat = filterNagarsevaks(BVA_NAGARSEVAKS_2026, { query: '29c' });
  assert.equal(bySeat.length, 1);
  assert.equal(bySeat[0].name, 'Afif Jamil Ahmed Sheikh');

  const bySrNo = filterNagarsevaks(BVA_NAGARSEVAKS_2026, { query: '69' });
  assert.equal(bySrNo.length, 1);
  assert.equal(bySrNo[0].seat, '29B');
});

test('computeNagarsevakScrollMetrics computes progress, bottom detection, and non-scrollable bounds', () => {
  const atTop = computeNagarsevakScrollMetrics(0, 1200, 600, 70);
  assert.equal(atTop.canScroll, true);
  assert.equal(atTop.progressPct, 0);
  assert.equal(atTop.isAtBottom, false);

  const atMid = computeNagarsevakScrollMetrics(300, 1200, 600, 70);
  assert.equal(atMid.progressPct, 50);
  assert.equal(atMid.isAtBottom, false);

  const atBottom = computeNagarsevakScrollMetrics(596, 1200, 600, 70);
  assert.equal(atBottom.isAtBottom, true);

  const fitsViewport = computeNagarsevakScrollMetrics(0, 500, 600, 4);
  assert.equal(fitsViewport.canScroll, false);
  assert.equal(fitsViewport.progressPct, 100);
  assert.equal(fitsViewport.isAtBottom, true);

  const empty = computeNagarsevakScrollMetrics(0, 0, 600, 0);
  assert.equal(empty.canScroll, false);
  assert.equal(empty.progressPct, 0);
});
