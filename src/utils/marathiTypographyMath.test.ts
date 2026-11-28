import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BVA_MARATHI_PHRASES,
  evaluateMarathiTypographyState
} from './marathiTypographyMath';

test('Marathi phrases preserve exact authentic Devanagari spelling, conjuncts, and matras', () => {
  assert.equal(BVA_MARATHI_PHRASES.appa, 'आपले अप्पा');
  assert.equal(BVA_MARATHI_PHRASES.dada, 'आपले दादा');
  assert.equal(BVA_MARATHI_PHRASES.bhoomiputra, 'भूमिपुत्र');
  assert.equal(BVA_MARATHI_PHRASES.vasaiVirarBhoomiputra, 'वसई-विरारचे भूमिपुत्र');
  assert.equal(BVA_MARATHI_PHRASES.combinedTop, 'आपले अप्पा, आपले दादा');
  assert.equal(BVA_MARATHI_PHRASES.combinedBottom, 'वसई-विरारचे भूमिपुत्र');
  assert.equal(
    BVA_MARATHI_PHRASES.fullTheme,
    'आपले अप्पा, आपले दादा — वसई-विरारचे भूमिपुत्र'
  );
});

test('Marathi 3D typography reveals selectively per chapter and never floats all phrases permanently', () => {
  // 1. Hero: Keep Hero stage 100% clean & unobstructed so foreground leadership headings stay razor-sharp
  const hero = evaluateMarathiTypographyState({
    scrollProgress: 0.0,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  assert.equal(hero.activePhraseKey, 'none');
  assert.equal(hero.appa.visible, false);
  assert.equal(hero.dada.visible, false);
  assert.equal(hero.bhoomiputra.visible, false);
  assert.equal(hero.vasaiVirarBhoomiputra.visible, false);
  assert.equal(hero.combinedFinale.visible, false);

  // 2. About, History, Development: Clean uncluttered background (no phrases crowding the stage)
  for (const p of [0.17, 0.51, 0.68]) {
    const clean = evaluateMarathiTypographyState({
      scrollProgress: p,
      viewportWidth: 1440,
      viewportHeight: 900,
      elapsedTime: 0
    });
    assert.equal(clean.activePhraseKey, 'none', `Expected clean stage at scroll ${p}`);
    assert.equal(clean.appa.visible, false);
    assert.equal(clean.dada.visible, false);
    assert.equal(clean.bhoomiputra.visible, false);
    assert.equal(clean.combinedFinale.visible, false);
  }

  // 3. Leadership: Prominent dimensional reveal of आपले अप्पा & आपले दादा
  const leadership = evaluateMarathiTypographyState({
    scrollProgress: 0.34,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  assert.equal(leadership.activePhraseKey, 'leadership-pair');
  assert.ok(leadership.appa.visible && leadership.appa.opacity > 0.7, 'Leadership Appa must reveal clearly');
  assert.ok(leadership.dada.visible && leadership.dada.opacity > 0.7, 'Leadership Dada must reveal clearly');

  // 4. Discover Vasai-Virar: First reveals भूमिपुत्र, followed smoothly by वसई-विरारचे भूमिपुत्र
  const exploreEarly = evaluateMarathiTypographyState({
    scrollProgress: 0.84,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  assert.equal(exploreEarly.activePhraseKey, 'bhoomiputra');
  assert.ok(exploreEarly.bhoomiputra.visible && exploreEarly.bhoomiputra.opacity > 0.8);

  const exploreLate = evaluateMarathiTypographyState({
    scrollProgress: 0.9,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  assert.equal(exploreLate.activePhraseKey, 'vasaiVirarBhoomiputra');
  assert.ok(exploreLate.vasaiVirarBhoomiputra.visible && exploreLate.vasaiVirarBhoomiputra.opacity > 0.75);

  // 5. Final section / Footer: Combined identity composition
  const closing = evaluateMarathiTypographyState({
    scrollProgress: 1.0,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  assert.equal(closing.activePhraseKey, 'combinedFinale');
  assert.ok(closing.combinedFinale.visible && closing.combinedFinale.opacity > 0.9);
  assert.equal(closing.bhoomiputra.visible, false);
});

test('Marathi 3D typography choreography is strictly reversible and has a separate mobile composition', () => {
  const probes = [0.0, 0.17, 0.34, 0.51, 0.68, 0.84, 0.9, 1.0];
  const down = probes.map((p) =>
    evaluateMarathiTypographyState({
      scrollProgress: p,
      viewportWidth: 1440,
      viewportHeight: 900,
      elapsedTime: 0
    })
  );
  const up = [...probes]
    .reverse()
    .map((p) =>
      evaluateMarathiTypographyState({
        scrollProgress: p,
        viewportWidth: 1440,
        viewportHeight: 900,
        elapsedTime: 0
      })
    )
    .reverse();

  for (let i = 0; i < probes.length; i++) {
    assert.deepEqual(down[i], up[i], `State mismatch on reverse scroll at p=${probes[i]}`);
  }

  // Verify separate mobile composition (centered X=0, distinct mobile scale, calmer rotation)
  const desktopLead = evaluateMarathiTypographyState({
    scrollProgress: 0.34,
    viewportWidth: 1440,
    viewportHeight: 900,
    elapsedTime: 0
  });
  const mobileLead = evaluateMarathiTypographyState({
    scrollProgress: 0.34,
    viewportWidth: 390,
    viewportHeight: 844,
    elapsedTime: 0
  });
  assert.equal(desktopLead.isMobileComposition, false);
  assert.equal(mobileLead.isMobileComposition, true);
  assert.ok(Math.abs(desktopLead.appa.position[0]) > 1.2, 'Desktop leadership Appa sits off-center');
  assert.equal(mobileLead.appa.position[0], 0, 'Mobile leadership Appa uses centered single-column layout');
  assert.equal(mobileLead.dada.position[0], 0, 'Mobile leadership Dada uses centered single-column layout');
  assert.ok(mobileLead.appa.scale < desktopLead.appa.scale, 'Mobile typography uses dedicated mobile scale');
  assert.ok(
    Math.abs(mobileLead.appa.rotation[1]) < Math.abs(desktopLead.appa.rotation[1]),
    'Mobile typography uses calmer simpler transitions'
  );
});
