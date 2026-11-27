import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HERO_COPY,
  HERO_ENTRANCE_TIMELINE,
  getHeroEntranceTotalSeconds,
  getLocalizedHeroText
} from './heroConfig';

test('English Hero copy uses clean leadership labels without Nalasopara/Vasai eyebrow prefixes', () => {
  assert.equal(HERO_COPY.kshitij.eyebrow.en, 'NEXT-GENERATION LEADERSHIP');
  assert.equal(HERO_COPY.kshitij.displayFirst, 'KSHITIJ');
  assert.equal(HERO_COPY.kshitij.displayLast, 'THAKUR');
  assert.equal(HERO_COPY.kshitij.familiarName.en, 'Kshitij Thakur (Dada)');
  assert.equal(HERO_COPY.kshitij.credential.en, 'Former 3-Term MLA · Nalasopara');
  assert.equal(
    HERO_COPY.kshitij.description.en,
    'A new-generation voice in public life, focused on civic representation, youth opportunity and the future of Vasai–Virar.'
  );

  assert.equal(HERO_COPY.hitendra.eyebrow.en, 'REGIONAL LEADERSHIP');
  assert.equal(HERO_COPY.hitendra.displayFirst, 'HITENDRA');
  assert.equal(HERO_COPY.hitendra.displayLast, 'THAKUR');
  assert.equal(HERO_COPY.hitendra.familiarName.en, 'Hitendra Thakur (Appa)');
  assert.equal(HERO_COPY.hitendra.credential.en, 'Senior BVA Leader · Former MLA, Vasai');
  assert.equal(
    HERO_COPY.hitendra.description.en,
    'A longstanding presence in regional public life, associated with representation, education and civic development across Vasai–Virar.'
  );

  assert.equal(HERO_COPY.caption.en, 'Two Generations of Public Life · One Vasai–Virar Story');
  assert.equal(HERO_COPY.ctaDiscover.en, 'Discover Vasai–Virar');
  assert.equal(HERO_COPY.ctaJourney.en, 'Explore Our Journey');
});

test('Marathi and Hindi hero labels and familiar names remain authentic across languages', () => {
  assert.equal(HERO_COPY.kshitij.eyebrow.mr, 'नव्या पिढीचे नेतृत्व');
  assert.equal(HERO_COPY.kshitij.eyebrow.hi, 'नई पीढ़ी का नेतृत्व');
  assert.equal(HERO_COPY.hitendra.eyebrow.mr, 'प्रादेशिक नेतृत्व');
  assert.equal(HERO_COPY.hitendra.eyebrow.hi, 'क्षेत्रीय नेतृत्व');

  assert.equal(HERO_COPY.kshitij.familiarName.mr, 'क्षितिज ठाकूर (दादा)');
  assert.equal(HERO_COPY.kshitij.familiarName.hi, 'क्षितिज ठाकूर (दादा)');
  assert.equal(HERO_COPY.hitendra.familiarName.mr, 'हितेंद्र ठाकूर (अप्पा)');
  assert.equal(HERO_COPY.hitendra.familiarName.hi, 'हितेंद्र ठाकूर (अप्पा)');

  for (const lang of ['en', 'mr', 'hi'] as const) {
    assert.ok(getLocalizedHeroText(HERO_COPY.kshitij.description, lang).length > 25);
    assert.ok(getLocalizedHeroText(HERO_COPY.hitendra.description, lang).length > 25);
    assert.ok(getLocalizedHeroText(HERO_COPY.caption, lang).length > 15);
  }
});

test('Hero entrance choreography stays within refined 1.1s to 1.6s budget and monotonic sequence', () => {
  const total = getHeroEntranceTotalSeconds();
  assert.ok(total >= 1.1 && total <= 1.6, `Expected total ${total}s to be within 1.1s..1.6s`);

  assert.ok(HERO_ENTRANCE_TIMELINE.background.delay <= HERO_ENTRANCE_TIMELINE.eyebrow.delay);
  assert.ok(HERO_ENTRANCE_TIMELINE.eyebrow.delay < HERO_ENTRANCE_TIMELINE.portrait.delay);
  assert.ok(HERO_ENTRANCE_TIMELINE.portrait.delay < HERO_ENTRANCE_TIMELINE.heading.delay);
  assert.ok(HERO_ENTRANCE_TIMELINE.heading.delay < HERO_ENTRANCE_TIMELINE.familiarName.delay);
  assert.ok(HERO_ENTRANCE_TIMELINE.familiarName.delay < HERO_ENTRANCE_TIMELINE.cta.delay);
});
