import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PODIUM_3D_SCENES,
  PODIUM_GOLD_PALETTE,
  computePodiumScrollProgress,
  getLocalizedPodiumScenes,
  getPodiumTypographyClasses,
  resolvePodiumPhase,
  splitLocalizedWords
} from './podiumTypographyRules';

test('PODIUM_3D_SCENES provides exact 5-scene translations in Marathi, Hindi, and English with no cross-language bleed', () => {
  assert.equal(PODIUM_3D_SCENES.length, 5);

  const mr = getLocalizedPodiumScenes('mr').map((s) => s.headline);
  assert.deepEqual(mr, [
    'आपले दादा!',
    'वसई-विरार-पालघरचे युवा नेतृत्व',
    'जनतेच्या मनातले, जनतेच्या विश्वासातले',
    'जनतेसाठी काम करणारे, विकासाचा ध्यास घेणारे',
    'आपले क्षितिज दादा!'
  ]);

  const hi = getLocalizedPodiumScenes('hi').map((s) => s.headline);
  assert.deepEqual(hi, [
    'अपने दादा!',
    'वसई-विरार-पालघर का युवा नेतृत्व',
    'जनता के दिलों में, जनता के विश्वास में',
    'जनता के लिए काम करने वाले, विकास को समर्पित',
    'अपने क्षितिज दादा!'
  ]);

  const en = getLocalizedPodiumScenes('en').map((s) => s.headline);
  assert.deepEqual(en, [
    'Our Dada!',
    'Young Leadership of Vasai–Virar–Palghar',
    'In the Hearts of the People, Trusted by the People',
    'Working for the People, Committed to Development',
    'Our Kshitij Dada!'
  ]);

  // Verify English scenes contain no Devanagari characters and Marathi/Hindi contain no Latin letters
  for (const line of en) {
    assert.equal(/[\u0900-\u097F]/.test(line), false);
  }
  for (const line of [...mr, ...hi]) {
    assert.equal(/[A-Za-z]/.test(line), false);
  }
});

test('splitLocalizedWords preserves intact Devanagari conjuncts and matras at word boundaries', () => {
  const words = splitLocalizedWords('आपले क्षितिज दादा!');
  assert.deepEqual(words, ['आपले', 'क्षितिज', 'दादा!']);

  const hiWords = splitLocalizedWords('जनता के लिए काम करने वाले, विकास को समर्पित');
  assert.equal(hiWords.includes('समर्पित'), true);
  assert.equal(hiWords.includes('वाले,'), true);
});

test('resolvePodiumPhase maps scroll progress [0..1] consistently across all 5 phases for seamless language switching', () => {
  assert.equal(resolvePodiumPhase(0.05).phaseId, 'scene1');
  assert.equal(resolvePodiumPhase(0.25).phaseId, 'scene2');
  assert.equal(resolvePodiumPhase(0.50).phaseId, 'scene3');

  // At 60% scroll progress (mid-scroll language switch scenario), phase resolves deterministically
  const at60 = resolvePodiumPhase(0.6);
  assert.equal(at60.clampedProgress, 0.6);
  assert.equal(at60.phaseIndex, 3);
  assert.equal(at60.phaseId, 'scene4');

  const at92 = resolvePodiumPhase(0.92);
  assert.equal(at92.phaseIndex, 4);
  assert.equal(at92.phaseId, 'scene5');
  assert.ok(at92.localProgress > 0.5 && at92.localProgress <= 1);
});

test('PODIUM_GOLD_PALETTE and typography classes enforce gold colorway and language-specific font families', () => {
  assert.equal(PODIUM_GOLD_PALETTE.metallicGold, '#D8AD58');
  assert.equal(PODIUM_GOLD_PALETTE.brightGold, '#FFD77A');
  assert.equal(PODIUM_GOLD_PALETTE.saffron, '#E58A19');
  assert.equal(PODIUM_GOLD_PALETTE.deepMaroon, '#380C16');
  assert.equal(PODIUM_GOLD_PALETTE.warmIvory, '#FFF3DE');

  assert.ok(getPodiumTypographyClasses('mr').fontClass.includes('font-marathi'));
  assert.ok(getPodiumTypographyClasses('hi').fontClass.includes('font-marathi'));
  assert.ok(getPodiumTypographyClasses('en').fontClass.includes('font-display'));
});

test('computePodiumScrollProgress traverses [0..1] smoothly across all 5 phases on desktop sticky track and mobile', () => {
  // Desktop 1440x900 with 1120px right-column scroll track
  const pStart = computePodiumScrollProgress(550, 1120, 900, true);
  const pMid = computePodiumScrollProgress(185, 1120, 900, true);
  const pEnd = computePodiumScrollProgress(-140, 1120, 900, true);

  assert.equal(pStart, 0);
  assert.equal(resolvePodiumPhase(pStart).phaseIndex, 0);
  assert.ok(pMid > 0.4 && pMid < 0.65);
  assert.equal(resolvePodiumPhase(pMid).phaseIndex, 2);
  assert.equal(pEnd, 1);
  assert.equal(resolvePodiumPhase(pEnd).phaseIndex, 4);

  // Mobile 390x844 compact embed fallback
  const mStart = computePodiumScrollProgress(700, 400, 844, false);
  const mEnd = computePodiumScrollProgress(100, 400, 844, false);
  assert.equal(mStart, 0);
  assert.equal(mEnd, 1);

  // Mobile 390x844 sticky runway (1320px track height) traverses phases 1 -> 3 -> 5 evenly while pinned
  const msStart = computePodiumScrollProgress(100, 1320, 844, false);
  const msMid = computePodiumScrollProgress(-220, 1320, 844, false);
  const msEnd = computePodiumScrollProgress(-550, 1320, 844, false);
  assert.equal(msStart, 0);
  assert.equal(resolvePodiumPhase(msStart).phaseIndex, 0);
  assert.ok(msMid > 0.42 && msMid < 0.58);
  assert.equal(resolvePodiumPhase(msMid).phaseIndex, 2);
  assert.equal(msEnd, 1);
  assert.equal(resolvePodiumPhase(msEnd).phaseIndex, 4);
});
