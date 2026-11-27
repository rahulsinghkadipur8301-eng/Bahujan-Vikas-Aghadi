import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRouteTransitionKey,
  resolveMotionPreferences,
  shouldSkipScrollRevealElement
} from './motionRules';

test('buildRouteTransitionKey generates unique deterministic keys for routes and sub-tabs', () => {
  assert.equal(buildRouteTransitionKey('home'), 'home');
  assert.equal(buildRouteTransitionKey('leadership', 'kshitij-thakur'), 'leadership:kshitij-thakur');
  assert.equal(buildRouteTransitionKey('elections', 'nagarsevaks'), 'elections:nagarsevaks');
  assert.notEqual(
    buildRouteTransitionKey('leadership', 'hitendra-thakur'),
    buildRouteTransitionKey('leadership', 'kshitij-thakur')
  );
});

test('resolveMotionPreferences adapts smoothly across reduced-motion, mobile, and desktop', () => {
  const reduced = resolveMotionPreferences(true, false);
  assert.equal(reduced.reduced, true);
  assert.equal(reduced.routeDuration, 0);
  assert.equal(reduced.routeY, 0);
  assert.equal(reduced.cardY, 0);

  const mobile = resolveMotionPreferences(false, true);
  assert.equal(mobile.reduced, false);
  assert.ok(mobile.routeDuration > 0 && mobile.routeDuration < 0.45);
  assert.ok(mobile.cardY > 0 && mobile.cardY <= 20);

  const desktop = resolveMotionPreferences(false, false);
  assert.equal(desktop.reduced, false);
  assert.ok(desktop.routeDuration >= 0.4 && desktop.routeDuration <= 0.6);
  assert.ok(desktop.cardY > mobile.cardY);
  assert.ok(desktop.parallaxShift > mobile.parallaxShift);
});

test('shouldSkipScrollRevealElement protects sticky containers, hero, podium 3D, and Nagarsevak roster', () => {
  const safeCard = shouldSkipScrollRevealElement({
    isInsideHero: false,
    isInsidePodiumShowcase: false,
    isInsideNagarsevakRoster: false,
    isStickyElement: false,
    hasStickyDescendant: false
  });
  assert.equal(safeCard, false);

  assert.equal(
    shouldSkipScrollRevealElement({
      isInsideHero: true,
      isInsidePodiumShowcase: false,
      isInsideNagarsevakRoster: false,
      isStickyElement: false,
      hasStickyDescendant: false
    }),
    true
  );

  assert.equal(
    shouldSkipScrollRevealElement({
      isInsideHero: false,
      isInsidePodiumShowcase: true,
      isInsideNagarsevakRoster: false,
      isStickyElement: false,
      hasStickyDescendant: false
    }),
    true
  );

  assert.equal(
    shouldSkipScrollRevealElement({
      isInsideHero: false,
      isInsidePodiumShowcase: false,
      isInsideNagarsevakRoster: true,
      isStickyElement: false,
      hasStickyDescendant: false
    }),
    true
  );

  assert.equal(
    shouldSkipScrollRevealElement({
      isInsideHero: false,
      isInsidePodiumShowcase: false,
      isInsideNagarsevakRoster: false,
      isStickyElement: false,
      hasStickyDescendant: true
    }),
    true
  );
});
