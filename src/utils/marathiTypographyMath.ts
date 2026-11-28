import { BvaChapterAnchor, normalizeChapterAnchors } from './bvaWhistleFlowMath';

/**
 * Exact authentic Marathi Devanagari identity phrases for Bahujan Vikas Aaghadi (BVA).
 * Preserves exact spelling, conjuncts (प्प, त्र), and vowel matras (ि, ू, े, ा).
 */
export const BVA_MARATHI_PHRASES = {
  appa: 'आपले अप्पा',
  dada: 'आपले दादा',
  bhoomiputra: 'भूमिपुत्र',
  vasaiVirarBhoomiputra: 'वसई-विरारचे भूमिपुत्र',
  combinedTop: 'आपले अप्पा, आपले दादा',
  combinedBottom: 'वसई-विरारचे भूमिपुत्र',
  fullTheme: 'आपले अप्पा, आपले दादा — वसई-विरारचे भूमिपुत्र'
} as const;

export type MarathiPhraseUnitId =
  | 'appa'
  | 'dada'
  | 'bhoomiputra'
  | 'vasaiVirarBhoomiputra'
  | 'combinedFinale';

export interface MarathiPhrasePose {
  id: MarathiPhraseUnitId;
  visible: boolean;
  opacity: number;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  haloOpacity: number;
  shimmerPhase: number;
}

export interface MarathiTypographyState {
  isMobileComposition: boolean;
  activePhraseKey: MarathiPhraseUnitId | 'hero-pair' | 'leadership-pair' | 'none';
  appa: MarathiPhrasePose;
  dada: MarathiPhrasePose;
  bhoomiputra: MarathiPhrasePose;
  vasaiVirarBhoomiputra: MarathiPhrasePose;
  combinedFinale: MarathiPhrasePose;
}

export interface MarathiTypographyInput {
  scrollProgress: number;
  viewportWidth: number;
  viewportHeight: number;
  chapterAnchors?: BvaChapterAnchor[];
  pointerX?: number;
  pointerY?: number;
  elapsedTime?: number;
  reducedMotion?: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smootherstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/** Smooth bell window rising from [inStart..inEnd], holding, falling [outStart..outEnd] */
function envelopeWindow(
  p: number,
  inStart: number,
  inEnd: number,
  outStart: number,
  outEnd: number
): number {
  if (p <= inStart || p >= outEnd) return 0;
  if (p < inEnd) {
    return smootherstep((p - inStart) / Math.max(inEnd - inStart, 1e-4));
  }
  if (p > outStart) {
    return 1 - smootherstep((p - outStart) / Math.max(outEnd - outStart, 1e-4));
  }
  return 1;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Pure, deterministic, scroll-synchronized & strictly reversible choreography for all
 * cinematic 3D Marathi Devanagari typography units across desktop, tablet, and a
 * dedicated mobile composition.
 *
 * Placement is engineered for open background breathing zones (zero collision with
 * central leader faces, section titles, or opaque cards):
 * - Hero: Controlled subtle reveal of "आपले दादा" (upper-left sky) & "आपले अप्पा" (upper-right sky)
 *   high above the leader headings and raised hand.
 * - About / History / Development: Clean uncluttered stage (0 opacity).
 * - Leadership: Prominent dimensional reveal of "आपले अप्पा" (upper-left flank) & "आपले दादा"
 *   (upper-right flank) symmetrically framing the Leadership heading & cards.
 * - Discover Vasai–Virar: Regional identity moment — prominent golden "भूमिपुत्र" reveals in
 *   the open left flank, followed smoothly by "वसई-विरारचे भूमिपुत्र" in the open right flank.
 * - Final Section / Footer: Combined identity composition
 *   "आपले अप्पा, आपले दादा — वसई-विरारचे भूमिपुत्र" floating clearly in the open lower footer band.
 */
export function evaluateMarathiTypographyState(
  input: MarathiTypographyInput
): MarathiTypographyState {
  const p = clamp(Number.isFinite(input.scrollProgress) ? input.scrollProgress : 0, 0, 1);
  const width = Math.max(input.viewportWidth || 1440, 320);
  const isMobile = width <= 600;
  const isTablet = width > 600 && width <= 1024;
  const time = input.reducedMotion ? 0 : input.elapsedTime ?? 0;

  const ptrX = isMobile || isTablet || input.reducedMotion ? 0 : clamp(input.pointerX ?? 0, -1, 1);
  const ptrY = isMobile || isTablet || input.reducedMotion ? 0 : clamp(input.pointerY ?? 0, -1, 1);

  const normalized = normalizeChapterAnchors(input.chapterAnchors);
  const anchorOf = (id: string, fallback: number) =>
    normalized.find((item) => item.keyframe.id === id)?.progress ?? fallback;

  const heroP = anchorOf('hero', 0.0);
  const aboutP = anchorOf('about', 0.17);
  const leadP = anchorOf('leadership', 0.34);
  const histP = anchorOf('history', 0.51);
  const devP = anchorOf('development', 0.68);
  const exploreP = anchorOf('explore', 0.84);
  const closeP = anchorOf('closing', 1.0);

  // Calm floating rhythms (restrained on mobile)
  const floatAmp = isMobile ? 0.032 : 0.055;
  const floatA = Math.sin(time * 0.72) * floatAmp;
  const floatB = Math.cos(time * 0.66 + 0.9) * floatAmp;
  const rotBreath = isMobile ? 0.01 : 0.028;

  // Dedicated responsive compositions (mobile uses centered single-column bands, never shrunk desktop flanks)
  const flankX = isMobile ? 0.0 : isTablet ? 2.45 : 3.35;
  const mobileScaleFactor = width < 375 ? 0.7 : 0.78;
  const desktopScaleFactor = isTablet ? 0.8 : 1.0;

  // 1. HERO window: Keep Homepage Hero 100% clean & unobstructed so DOM headlines, eyebrows & portrait stay razor-sharp
  const heroWeight = 0;

  // 2. LEADERSHIP window (centered around leadP, cleanly 0 in About & History)
  const leadInStart = lerp(aboutP, leadP, 0.54);
  const leadInEnd = lerp(aboutP, leadP, 0.88);
  const leadOutStart = lerp(leadP, histP, 0.34);
  const leadOutEnd = lerp(leadP, histP, 0.68);
  const leadAppaW = envelopeWindow(p, leadInStart, leadInEnd, leadOutStart, leadOutEnd);
  const leadDadaW = envelopeWindow(
    p,
    lerp(aboutP, leadP, 0.64),
    lerp(aboutP, leadP, 0.96),
    lerp(leadP, histP, 0.42),
    lerp(leadP, histP, 0.76)
  );

  // 3. EXPLORE (Discover Vasai–Virar) sequential reveal:
  //    Stage A: "भूमिपुत्र" reveals prominently first (kept cleanly clear of #home-elections on mobile)
  //    Stage B: "वसई-विरारचे भूमिपुत्र" follows smoothly
  const expInStart = lerp(devP, exploreP, 0.72);
  const expMid = lerp(exploreP, closeP, 0.16);
  const expBhoomiW = envelopeWindow(
    p,
    expInStart,
    lerp(devP, exploreP, 0.92),
    expMid,
    lerp(exploreP, closeP, 0.44)
  );
  const expVasaiW = envelopeWindow(
    p,
    lerp(devP, exploreP, 0.84),
    lerp(exploreP, closeP, 0.22),
    lerp(exploreP, closeP, 0.52),
    lerp(exploreP, closeP, 0.74)
  );

  // 4. CLOSING FINALE (Final section / Footer):
  //    Combined "आपले अप्पा, आपले दादा — वसई-विरारचे भूमिपुत्र"
  const closeInStart = lerp(exploreP, closeP, 0.58);
  const closeInEnd = lerp(exploreP, closeP, 0.86);
  const closeW =
    p <= closeInStart
      ? 0
      : smootherstep((p - closeInStart) / Math.max(closeInEnd - closeInStart, 0.02));

  // Compose APPA ("आपले अप्पा"):
  // - Hero: open upper-right sky well above Hitendra Thakur heading & raised hand
  // - Leadership: open upper-left flank framing the Leadership header & cards cleanly
  const appaHeroOp = heroWeight * (isMobile ? 0.5 : 0.62);
  const appaLeadOp = leadAppaW * (isMobile ? 0.8 : 0.9);
  const appaUseLead = appaLeadOp >= appaHeroOp;
  const appaOpacity = Math.max(appaHeroOp, appaLeadOp);

  const appaPos: [number, number, number] = isMobile
    ? appaUseLead
      ? [0.0, 2.02 + floatA + (1 - leadAppaW) * -0.15, -2.0]
      : [0.0, 2.15 + floatA, -2.25]
    : appaUseLead
    ? [-flankX + ptrX * 0.14, 1.56 + floatA - ptrY * 0.08, -1.72 + (1 - leadAppaW) * -0.4]
    : [flankX * 0.96 + ptrX * 0.12, 2.04 + floatA - ptrY * 0.06, -2.18];

  const appaRot: [number, number, number] = isMobile
    ? [0.02, Math.sin(time * 0.45) * rotBreath, 0]
    : appaUseLead
    ? [0.03 - ptrY * 0.03, 0.16 + Math.sin(time * 0.45) * rotBreath + ptrX * 0.05, 0.01]
    : [0.02 - ptrY * 0.02, -0.1 + Math.sin(time * 0.4) * rotBreath, 0.0];

  const appaScale = isMobile
    ? (appaUseLead ? 0.82 : 0.66) * mobileScaleFactor
    : (appaUseLead ? 0.96 : 0.72) * desktopScaleFactor * (0.94 + 0.06 * appaOpacity);

  // Compose DADA ("आपले दादा"):
  // - Hero: open upper-left sky well above Kshitij Thakur heading
  // - Leadership: open upper-right flank balancing "आपले अप्पा" symmetrically
  const dadaHeroOp = heroWeight * (isMobile ? 0.48 : 0.62);
  const dadaLeadOp = leadDadaW * (isMobile ? 0.8 : 0.9);
  const dadaUseLead = dadaLeadOp >= dadaHeroOp;
  const dadaOpacity = Math.max(dadaHeroOp, dadaLeadOp);

  const dadaPos: [number, number, number] = isMobile
    ? dadaUseLead
      ? [0.0, -1.96 + floatB + (1 - leadDadaW) * 0.15, -2.0]
      : [0.0, -2.06 + floatB, -2.25]
    : dadaUseLead
    ? [flankX + ptrX * 0.14, 1.56 + floatB - ptrY * 0.08, -1.72 + (1 - leadDadaW) * -0.4]
    : [-flankX * 0.96 + ptrX * 0.12, 2.04 + floatB - ptrY * 0.06, -2.18];

  const dadaRot: [number, number, number] = isMobile
    ? [-0.02, -Math.sin(time * 0.42) * rotBreath, 0]
    : dadaUseLead
    ? [0.03 - ptrY * 0.03, -0.16 - Math.sin(time * 0.45) * rotBreath + ptrX * 0.05, -0.01]
    : [0.02 - ptrY * 0.02, 0.1 - Math.sin(time * 0.4) * rotBreath, 0.0];

  const dadaScale = isMobile
    ? (dadaUseLead ? 0.82 : 0.66) * mobileScaleFactor
    : (dadaUseLead ? 0.96 : 0.72) * desktopScaleFactor * (0.94 + 0.06 * dadaOpacity);

  // Compose BHOOMIPUTRA ("भूमिपुत्र"): Discover Vasai–Virar open upper-left sky flank
  const bhoomiOpacity = expBhoomiW * (isMobile ? 0.86 : 0.94);
  const bhoomiPos: [number, number, number] = isMobile
    ? [0.0, 2.02 + floatA + (1 - expBhoomiW) * -0.18, -1.95]
    : [-flankX * 0.96 + ptrX * 0.15, 1.58 + floatA - ptrY * 0.08, -1.62 + (1 - expBhoomiW) * -0.45];
  const bhoomiRot: [number, number, number] = isMobile
    ? [0.02, Math.sin(time * 0.38) * rotBreath, 0]
    : [0.03 - ptrY * 0.03, 0.15 + Math.sin(time * 0.42) * rotBreath + ptrX * 0.05, 0.0];
  const bhoomiScale = isMobile
    ? 0.9 * mobileScaleFactor * (0.92 + 0.08 * expBhoomiW)
    : 0.96 * desktopScaleFactor * (0.92 + 0.08 * expBhoomiW);

  // Compose VASAI-VIRAR BHOOMIPUTRA ("वसई-विरारचे भूमिपुत्र"): follows "भूमिपुत्र" in open upper-right flank
  const vasaiOpacity = expVasaiW * (isMobile ? 0.84 : 0.92);
  const vasaiPos: [number, number, number] = isMobile
    ? [0.0, -1.94 + floatB + (1 - expVasaiW) * 0.18, -2.0]
    : [flankX * 0.94 + ptrX * 0.14, 1.58 + floatB - ptrY * 0.08, -1.66 + (1 - expVasaiW) * -0.45];
  const vasaiRot: [number, number, number] = isMobile
    ? [-0.02, -Math.sin(time * 0.36) * rotBreath, 0]
    : [0.03 - ptrY * 0.03, -0.15 - Math.sin(time * 0.4) * rotBreath + ptrX * 0.05, 0.0];
  const vasaiScale = isMobile
    ? 0.8 * mobileScaleFactor * (0.92 + 0.08 * expVasaiW)
    : 0.84 * desktopScaleFactor * (0.92 + 0.08 * expVasaiW);

  // Compose COMBINED FINALE ("आपले अप्पा, आपले दादा — वसई-विरारचे भूमिपुत्र"):
  // Positioned cleanly in the open lower footer band so it is 100% unobstructed by upper Explore cards
  const finaleOpacity = closeW * (isMobile ? 0.88 : 0.94);
  const finalePos: [number, number, number] = isMobile
    ? [0.0, -1.48 + floatA * 1.1 + (1 - closeW) * -0.2, -1.85]
    : [0.0 + ptrX * 0.14, -1.58 + floatA * 1.1 - ptrY * 0.07, -1.18 + (1 - closeW) * -0.45];
  const finaleRot: [number, number, number] = isMobile
    ? [0.02, Math.sin(time * 0.34) * rotBreath, 0]
    : [-0.02 - ptrY * 0.03, Math.sin(time * 0.36) * rotBreath + ptrX * 0.05, 0.0];
  const finaleScale = isMobile
    ? 0.86 * mobileScaleFactor * (0.92 + 0.08 * closeW)
    : 0.98 * desktopScaleFactor * (0.9 + 0.1 * closeW);

  // Determine active telemetry phrase key
  let activePhraseKey: MarathiTypographyState['activePhraseKey'] = 'none';
  if (finaleOpacity >= 0.25) {
    activePhraseKey = 'combinedFinale';
  } else if (vasaiOpacity >= 0.25 && vasaiOpacity >= bhoomiOpacity) {
    activePhraseKey = 'vasaiVirarBhoomiputra';
  } else if (bhoomiOpacity >= 0.25) {
    activePhraseKey = 'bhoomiputra';
  } else if (leadAppaW >= 0.25 || leadDadaW >= 0.25) {
    activePhraseKey = 'leadership-pair';
  } else if (heroWeight >= 0.25) {
    activePhraseKey = 'hero-pair';
  }

  return {
    isMobileComposition: isMobile,
    activePhraseKey,
    appa: {
      id: 'appa',
      visible: appaOpacity > 0.02,
      opacity: appaOpacity,
      position: appaPos,
      rotation: appaRot,
      scale: appaScale,
      haloOpacity: appaUseLead ? leadAppaW * (isMobile ? 0.36 : 0.56) : heroWeight * 0.22,
      shimmerPhase: time * 0.65 + 0.2
    },
    dada: {
      id: 'dada',
      visible: dadaOpacity > 0.02,
      opacity: dadaOpacity,
      position: dadaPos,
      rotation: dadaRot,
      scale: dadaScale,
      haloOpacity: dadaUseLead ? leadDadaW * (isMobile ? 0.36 : 0.56) : heroWeight * 0.22,
      shimmerPhase: time * 0.65 + 1.8
    },
    bhoomiputra: {
      id: 'bhoomiputra',
      visible: bhoomiOpacity > 0.02,
      opacity: bhoomiOpacity,
      position: bhoomiPos,
      rotation: bhoomiRot,
      scale: bhoomiScale,
      haloOpacity: expBhoomiW * (isMobile ? 0.42 : 0.62),
      shimmerPhase: time * 0.7 + 0.7
    },
    vasaiVirarBhoomiputra: {
      id: 'vasaiVirarBhoomiputra',
      visible: vasaiOpacity > 0.02,
      opacity: vasaiOpacity,
      position: vasaiPos,
      rotation: vasaiRot,
      scale: vasaiScale,
      haloOpacity: expVasaiW * (isMobile ? 0.4 : 0.58),
      shimmerPhase: time * 0.7 + 2.4
    },
    combinedFinale: {
      id: 'combinedFinale',
      visible: finaleOpacity > 0.02,
      opacity: finaleOpacity,
      position: finalePos,
      rotation: finaleRot,
      scale: finaleScale,
      haloOpacity: closeW * (isMobile ? 0.45 : 0.68),
      shimmerPhase: time * 0.6 + 1.1
    }
  };
}
