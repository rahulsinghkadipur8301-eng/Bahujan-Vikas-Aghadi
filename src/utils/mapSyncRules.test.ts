import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDestinationZoom,
  computeMapTransitionDurationMs,
  easeInOutCubic,
  getCategoryPinStyle,
  pickActiveCardId,
  shouldIgnoreObserverUpdate
} from './mapSyncRules.ts';

test('computeMapTransitionDurationMs scales smoothly between 420ms and 850ms by Haversine distance', () => {
  const vasaiFort = { lat: 19.3304, lng: 72.8152 };
  const nearbyFort = { lat: 19.332, lng: 72.816 };
  const virarJivdani = { lat: 19.4559, lng: 72.8256 };
  const kelvaFar = { lat: 19.6152, lng: 72.7318 };

  assert.equal(computeMapTransitionDurationMs(null, vasaiFort), 480);
  assert.equal(computeMapTransitionDurationMs(vasaiFort, nearbyFort), 420);

  const midDuration = computeMapTransitionDurationMs(vasaiFort, virarJivdani);
  assert.ok(midDuration > 480 && midDuration < 800, `Expected mid duration, got ${midDuration}`);

  assert.equal(computeMapTransitionDurationMs(vasaiFort, kelvaFar), 850);
});

test('computeDestinationZoom returns readable zoom levels per category and municipal boundary', () => {
  assert.equal(computeDestinationZoom('temples', false), 15);
  assert.equal(computeDestinationZoom('heritage', false), 15);
  assert.equal(computeDestinationZoom('beaches', false), 14);
  assert.equal(computeDestinationZoom('nature', false), 14);
  assert.equal(computeDestinationZoom('nearby', true), 13);
  assert.equal(computeDestinationZoom('temples', true), 13);
});

test('shouldIgnoreObserverUpdate enforces bidirectional loop-prevention lock window', () => {
  assert.equal(shouldIgnoreObserverUpdate(1000, 1800), true);
  assert.equal(shouldIgnoreObserverUpdate(1799, 1800), true);
  assert.equal(shouldIgnoreObserverUpdate(1800, 1800), false);
  assert.equal(shouldIgnoreObserverUpdate(2100, 1800), false);
});

test('pickActiveCardId selects the visible card closest to the editorial reading line', () => {
  const samples = [
    { id: 'card-a', top: 40, bottom: 200, isIntersecting: true },
    { id: 'card-b', top: 220, bottom: 380, isIntersecting: true },
    { id: 'card-c', top: 400, bottom: 560, isIntersecting: false }
  ];
  assert.equal(pickActiveCardId(samples, 290), 'card-b');
  assert.equal(pickActiveCardId(samples, 110), 'card-a');
  assert.equal(
    pickActiveCardId(
      samples.map((s) => ({ ...s, isIntersecting: false })),
      290
    ),
    null
  );
});

test('getCategoryPinStyle provides distinct category colors and easeInOutCubic is bounded [0,1]', () => {
  const temple = getCategoryPinStyle('temples');
  const beach = getCategoryPinStyle('beaches');
  const fort = getCategoryPinStyle('heritage');
  assert.notEqual(temple.colorHex, beach.colorHex);
  assert.notEqual(beach.colorHex, fort.colorHex);

  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(0.5), 0.5);
  assert.equal(easeInOutCubic(1), 1);
  assert.equal(easeInOutCubic(-0.2), 0);
  assert.equal(easeInOutCubic(1.5), 1);
});
