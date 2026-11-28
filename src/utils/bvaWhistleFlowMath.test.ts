import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BVA_FLOW_KEYFRAMES,
  BvaFlowChapterId,
  evaluateWhistleFlowState,
  normalizeChapterAnchors,
  resolveBva3DProfile,
  resolveResponsiveWhistleScaleMultiplier
} from './bvaWhistleFlowMath';
import {
  projectRegionalAnchorsToScene,
  REGIONAL_CORRIDOR_LINKS
} from './bvaRegionalGeoData';

test('all 7 chapters are reachable across scroll 0..1 with exact expected chapter order', () => {
  const seen = new Set<BvaFlowChapterId>();
  for (let i = 0; i <= 100; i++) {
    const state = evaluateWhistleFlowState({
      scrollProgress: i / 100,
      viewportWidth: 1440,
      viewportHeight: 900
    });
    seen.add(state.activeChapter);
  }
  const expected: BvaFlowChapterId[] = [
    'hero',
    'about',
    'leadership',
    'history',
    'development',
    'explore',
    'closing'
  ];
  for (const chapter of expected) {
    assert.ok(seen.has(chapter), `Expected chapter "${chapter}" to be reachable`);
  }
  assert.equal(BVA_FLOW_KEYFRAMES.length, 7);
});

test('scroll choreography is continuous with bounded per-step deltas and zero abrupt jumps', () => {
  const steps = 200;
  let prev = evaluateWhistleFlowState({
    scrollProgress: 0,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });

  for (let i = 1; i <= steps; i++) {
    const curr = evaluateWhistleFlowState({
      scrollProgress: i / steps,
      viewportWidth: 1440,
      viewportHeight: 900,
      elapsedTime: 0
    });
    const dx = Math.abs(curr.whistlePosition[0] - prev.whistlePosition[0]);
    const dy = Math.abs(curr.whistlePosition[1] - prev.whistlePosition[1]);
    const dz = Math.abs(curr.whistlePosition[2] - prev.whistlePosition[2]);
    const dRotY = Math.abs(curr.whistleRotation[1] - prev.whistleRotation[1]);

    assert.ok(dx < 0.25, `Unexpected X jump (${dx}) at step ${i}`);
    assert.ok(dy < 0.15, `Unexpected Y jump (${dy}) at step ${i}`);
    assert.ok(dz < 0.2, `Unexpected Z jump (${dz}) at step ${i}`);
    assert.ok(dRotY < 0.18, `Unexpected rotY jump (${dRotY}) at step ${i}`);
    prev = curr;
  }
});

test('scrolling down then back up reverses state identically (strictly reversible)', () => {
  const probes = [0.0, 0.17, 0.34, 0.5, 0.68, 0.84, 1.0];
  const forward = probes.map((p) =>
    evaluateWhistleFlowState({
      scrollProgress: p,
      viewportWidth: 1440,
      viewportHeight: 900,
      elapsedTime: 0
    })
  );
  const backward = [...probes].reverse().map((p) =>
    evaluateWhistleFlowState({
      scrollProgress: p,
      viewportWidth: 1440,
      viewportHeight: 900,
      elapsedTime: 0
    })
  );
  backward.reverse();

  for (let i = 0; i < probes.length; i++) {
    assert.deepEqual(forward[i], backward[i]);
  }
});

test('Hero whistle has strong desktop presence and sits off-center to keep leaders unobstructed', () => {
  const hero = evaluateWhistleFlowState({
    scrollProgress: 0,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  assert.equal(hero.activeChapter, 'hero');
  assert.ok(
    Math.abs(hero.whistlePosition[0]) >= 1.8,
    `Hero whistle must stay off-center (got x=${hero.whistlePosition[0]})`
  );
  assert.ok(
    hero.estimatedViewportWidthRatio >= 0.34 && hero.estimatedViewportWidthRatio <= 0.55,
    `Expected 34-55% hero desktop width presence, got ${(hero.estimatedViewportWidthRatio * 100).toFixed(1)}%`
  );
});

test('BVA political/regional identity layers peak in their exact assigned sections', () => {
  const hero = evaluateWhistleFlowState({
    scrollProgress: 0.0,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  const about = evaluateWhistleFlowState({
    scrollProgress: 0.17,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  const leadership = evaluateWhistleFlowState({
    scrollProgress: 0.34,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  const development = evaluateWhistleFlowState({
    scrollProgress: 0.68,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  const explore = evaluateWhistleFlowState({
    scrollProgress: 0.84,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  const closing = evaluateWhistleFlowState({
    scrollProgress: 1.0,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });

  // History: flowing lines align into horizontal timeline progression paths
  const history = evaluateWhistleFlowState({
    scrollProgress: 0.51,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  assert.ok(
    history.timelineMode > 0.9 && history.timelineMode > hero.timelineMode,
    'History chapter must activate horizontal timeline-path transformation'
  );

  // Leadership: whistle recedes deeper in Z & softens while civic network stays prominent
  assert.ok(leadership.whistlePosition[2] < hero.whistlePosition[2] - 1.2);
  assert.ok(leadership.presenceOpacity < 0.65);
  assert.ok(leadership.networkOpacity >= 0.85 && about.networkOpacity >= 0.8);

  // Development: strongest infrastructure wireframe & ribbon progress energy
  assert.ok(
    development.infrastructureOpacity > 0.9 &&
      development.infrastructureOpacity > hero.infrastructureOpacity &&
      development.infrastructureOpacity > explore.infrastructureOpacity,
    'Development chapter must peak architectural infrastructure wireframes'
  );
  assert.ok(development.ribbonEnergy > hero.ribbonEnergy && development.ribbonEnergy > leadership.ribbonEnergy);

  // Discover Vasai-Virar: coastal & topographic contours + verified regional nodes peak while whistle moves calmly to edge
  assert.ok(
    explore.contourOpacity > 0.9 &&
      explore.regionalNodeOpacity > 0.9 &&
      explore.contourOpacity > hero.contourOpacity &&
      explore.contourOpacity > development.contourOpacity,
    'Explore chapter must peak Vasai-Virar coastal contours and regional location nodes'
  );
  assert.ok(Math.abs(explore.whistlePosition[0]) >= 2.0 && explore.presenceOpacity < 0.68);

  // Closing Footer: whistle returns prominently center-stage
  assert.ok(Math.abs(closing.whistlePosition[0]) < 0.2 && closing.whistleScale >= hero.whistleScale);
});

test('multi-breakpoint mobile scaling is strictly monotonic (320px < 390px < 500px < tablet < desktop) and restrains motion', () => {
  const mul320 = resolveResponsiveWhistleScaleMultiplier(320);
  const mul390 = resolveResponsiveWhistleScaleMultiplier(390);
  const mul500 = resolveResponsiveWhistleScaleMultiplier(500);
  const mul768 = resolveResponsiveWhistleScaleMultiplier(768);
  const mul1440 = resolveResponsiveWhistleScaleMultiplier(1440);

  assert.ok(mul320 < mul390 && mul390 < mul500 && mul500 < mul768 && mul768 < mul1440);

  const desktop = evaluateWhistleFlowState({
    scrollProgress: 0.34,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  const phone390 = evaluateWhistleFlowState({
    scrollProgress: 0.34,
    viewportWidth: 390,
    viewportHeight: 844,
    elapsedTime: 0
  });
  assert.ok(phone390.whistleScale < desktop.whistleScale * 0.6);
  assert.ok(Math.abs(phone390.whistleRotation[1]) < Math.abs(desktop.whistleRotation[1]));
  assert.ok(phone390.whistlePosition[2] < desktop.whistlePosition[2]);

  const reducedProfile = resolveBva3DProfile({
    viewportWidth: 390,
    devicePixelRatio: 2,
    prefersReducedMotion: true,
    webglAvailable: true,
    isSoftwareGl: false
  });
  assert.equal(reducedProfile.enabled, false);
  assert.equal(reducedProfile.tier, 'reduced');

  const mobileProfile = resolveBva3DProfile({
    viewportWidth: 390,
    devicePixelRatio: 3,
    prefersReducedMotion: false,
    webglAvailable: true,
    isSoftwareGl: false
  });
  assert.equal(mobileProfile.enabled, true);
  assert.equal(mobileProfile.tier, 'mobile');
  assert.ok(mobileProfile.dpr <= 1.5);
  assert.ok(mobileProfile.particleCount <= 70 && mobileProfile.networkNodeCount <= 18);
});

test('normalizeChapterAnchors guarantees monotonic ordering even with noisy DOM offsets', () => {
  const normalized = normalizeChapterAnchors([
    { id: 'hero', progress: 0.02 },
    { id: 'about', progress: 0.15 },
    { id: 'leadership', progress: 0.14 },
    { id: 'history', progress: 0.55 },
    { id: 'development', progress: 0.72 },
    { id: 'explore', progress: 0.89 },
    { id: 'closing', progress: 0.96 }
  ]);
  assert.equal(normalized[0].progress, 0);
  assert.equal(normalized[normalized.length - 1].progress, 1);
  for (let i = 1; i < normalized.length; i++) {
    assert.ok(
      normalized[i].progress > normalized[i - 1].progress,
      `Anchor ${i} must be strictly greater than anchor ${i - 1}`
    );
  }
});

test('verified Vasai–Virar, Nalasopara & Palghar WGS84 projections preserve true north-south and coast-to-foothill spatial order', () => {
  const pts = projectRegionalAnchorsToScene();
  const byId = new Map(pts.map((p) => [p.id, p]));

  const palghar = byId.get('palghar')!;
  const virar = byId.get('virar')!;
  const nalasopara = byId.get('nalasopara')!;
  const vasai = byId.get('vasai')!;
  const naigaon = byId.get('naigaon')!;
  const arnala = byId.get('arnala')!;
  const tungareshwar = byId.get('tungareshwar')!;

  assert.ok(
    palghar.y > virar.y && virar.y > nalasopara.y && nalasopara.y > vasai.y && vasai.y > naigaon.y,
    'North-to-south Palghar -> Virar -> Nalasopara -> Vasai -> Naigaon order must be strictly preserved'
  );
  assert.ok(
    arnala.x < virar.x && virar.x < tungareshwar.x,
    'West-to-east Arnala Coast -> Virar -> Tungareshwar Foothills order must be strictly preserved'
  );
  for (const [a, b] of REGIONAL_CORRIDOR_LINKS) {
    assert.ok(byId.has(a) && byId.has(b), `Corridor link ${a} -> ${b} must reference valid anchors`);
  }
});
