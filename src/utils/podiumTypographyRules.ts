import { Lang } from '../data/dossier/types';

export interface PodiumSceneSpec {
  id: 'scene1' | 'scene2' | 'scene3' | 'scene4' | 'scene5';
  phaseIndex: 0 | 1 | 2 | 3 | 4;
  startProgress: number;
  endProgress: number;
  layer: 'middle-left' | 'middle-flank' | 'background-depth' | 'behind-podium' | 'foreground-hero';
  text: Record<Lang, string>;
}

/**
 * Exact multilingual 5-scene cinematic 3D typography copy for Kshitij Thakur (Dada).
 * Never displays multiple languages simultaneously; bound strictly to active site language.
 */
export const PODIUM_3D_SCENES: readonly PodiumSceneSpec[] = [
  {
    id: 'scene1',
    phaseIndex: 0,
    startProgress: 0.0,
    endProgress: 0.2,
    layer: 'middle-left',
    text: {
      mr: 'आपले दादा!',
      hi: 'अपने दादा!',
      en: 'Our Dada!'
    }
  },
  {
    id: 'scene2',
    phaseIndex: 1,
    startProgress: 0.2,
    endProgress: 0.4,
    layer: 'middle-flank',
    text: {
      mr: 'वसई-विरार-पालघरचे युवा नेतृत्व',
      hi: 'वसई-विरार-पालघर का युवा नेतृत्व',
      en: 'Young Leadership of Vasai–Virar–Palghar'
    }
  },
  {
    id: 'scene3',
    phaseIndex: 2,
    startProgress: 0.4,
    endProgress: 0.6,
    layer: 'background-depth',
    text: {
      mr: 'जनतेच्या मनातले, जनतेच्या विश्वासातले',
      hi: 'जनता के दिलों में, जनता के विश्वास में',
      en: 'In the Hearts of the People, Trusted by the People'
    }
  },
  {
    id: 'scene4',
    phaseIndex: 3,
    startProgress: 0.6,
    endProgress: 0.8,
    layer: 'behind-podium',
    text: {
      mr: 'जनतेसाठी काम करणारे, विकासाचा ध्यास घेणारे',
      hi: 'जनता के लिए काम करने वाले, विकास को समर्पित',
      en: 'Working for the People, Committed to Development'
    }
  },
  {
    id: 'scene5',
    phaseIndex: 4,
    startProgress: 0.8,
    endProgress: 1.0,
    layer: 'foreground-hero',
    text: {
      mr: 'आपले क्षितिज दादा!',
      hi: 'अपने क्षितिज दादा!',
      en: 'Our Kshitij Dada!'
    }
  }
] as const;

export const PODIUM_GOLD_PALETTE = {
  metallicGold: '#D8AD58',
  brightGold: '#FFD77A',
  saffron: '#E58A19',
  deepMaroon: '#380C16',
  warmIvory: '#FFF3DE'
} as const;

/**
 * Splits a localized headline strictly at word boundaries so Devanagari conjuncts
 * (क्ष, ष्ट, द्य, त्र, etc.) and vowel matras remain 100% intact without glyph corruption.
 */
export function splitLocalizedWords(sentence: string): string[] {
  return sentence
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0);
}

/**
 * Returns the 5 localized scene headlines + word arrays strictly for a single language.
 */
export function getLocalizedPodiumScenes(lang: Lang): Array<{
  id: PodiumSceneSpec['id'];
  phaseIndex: PodiumSceneSpec['phaseIndex'];
  startProgress: number;
  endProgress: number;
  layer: PodiumSceneSpec['layer'];
  headline: string;
  words: string[];
}> {
  return PODIUM_3D_SCENES.map((scene) => {
    const headline = scene.text[lang] ?? scene.text.mr;
    return {
      id: scene.id,
      phaseIndex: scene.phaseIndex,
      startProgress: scene.startProgress,
      endProgress: scene.endProgress,
      layer: scene.layer,
      headline,
      words: splitLocalizedWords(headline)
    };
  });
}

/**
 * Resolves the active phase index (0..4) and normalized phase progress (0..1)
 * for any master scroll progress in [0, 1]. Used to preserve exact visual phase
 * during live mid-scroll language switches (e.g., at 60% Marathi -> English -> Hindi).
 */
export function resolvePodiumPhase(rawProgress: number): {
  clampedProgress: number;
  phaseIndex: 0 | 1 | 2 | 3 | 4;
  phaseId: PodiumSceneSpec['id'];
  localProgress: number;
} {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(rawProgress) ? rawProgress : 0));
  let idx: 0 | 1 | 2 | 3 | 4 = 0;
  if (clamped >= 0.8) idx = 4;
  else if (clamped >= 0.6) idx = 3;
  else if (clamped >= 0.4) idx = 2;
  else if (clamped >= 0.2) idx = 1;
  else idx = 0;

  const scene = PODIUM_3D_SCENES[idx];
  const span = Math.max(0.0001, scene.endProgress - scene.startProgress);
  const localProgress = Math.max(0, Math.min(1, (clamped - scene.startProgress) / span));

  return {
    clampedProgress: clamped,
    phaseIndex: idx,
    phaseId: scene.id,
    localProgress
  };
}

/**
 * Pure deterministic scroll progress mapper [0..1] for the Kshitij Thakur podium track.
 * Keeps active 3D headline and active dot indicator 100% locked in sync on desktop sticky tracks and mobile scroll.
 */
export function computePodiumScrollProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
  isDesktop: boolean
): number {
  const vh = Math.max(320, viewportHeight);
  if (isDesktop) {
    const startTop = vh * 0.56;
    const endTop = Math.min(100, vh - rectHeight + 90);
    const span = Math.max(220, startTop - endTop);
    const raw = (startTop - rectTop) / span;
    return Math.max(0, Math.min(1, raw));
  }

  // Mobile sticky track (tall scroll runway >= 90% of viewport height)
  // Card pins at top ~74px and stays pinned until rectTop reaches ~(vh - rectHeight - 60)
  if (rectHeight > vh * 0.9) {
    const startTop = 90;
    const endTop = Math.min(-180, vh - rectHeight - 60);
    const span = Math.max(320, startTop - endTop);
    const raw = (startTop - rectTop) / span;
    return Math.max(0, Math.min(1, raw));
  }

  // Fallback for non-track compact mobile embeds
  const startTop = vh * 0.76;
  const endTop = vh * 0.14;
  const span = Math.max(220, startTop - endTop);
  const raw = (startTop - rectTop) / span;
  return Math.max(0, Math.min(1, raw));
}

/**
 * Returns language-specific font class and responsive sizing scale so longer English
 * phrases fit cleanly without overflowing while Marathi & Hindi render with crisp Mukta/Devanagari shaping.
 */
export function getPodiumTypographyClasses(lang: Lang): {
  fontClass: string;
  scene1Size: string;
  scene2Size: string;
  scene3Size: string;
  scene4Size: string;
  scene5Size: string;
  ariaLabel: string;
} {
  if (lang === 'en') {
    return {
      fontClass: 'font-display tracking-tight',
      scene1Size: 'text-3xl sm:text-4xl xl:text-[42px]',
      scene2Size: 'text-lg sm:text-xl xl:text-[23px]',
      scene3Size: 'text-lg sm:text-xl xl:text-[22px]',
      scene4Size: 'text-lg sm:text-xl xl:text-[22px]',
      scene5Size: 'text-2xl sm:text-[28px] xl:text-[32px]',
      ariaLabel:
        'Cinematic 3D gold typography presentation around Kshitij Thakur (Dada) standing at a wooden podium'
    };
  }

  return {
    fontClass: 'font-marathi tracking-normal',
    scene1Size: 'text-3xl sm:text-[38px] xl:text-[44px]',
    scene2Size: 'text-xl sm:text-2xl xl:text-[26px]',
    scene3Size: 'text-lg sm:text-[22px] xl:text-[24px]',
    scene4Size: 'text-lg sm:text-[22px] xl:text-[24px]',
    scene5Size: 'text-2xl sm:text-[30px] xl:text-[34px]',
    ariaLabel:
      lang === 'hi'
        ? 'वुडन पोडियम के पीछे खड़े क्षितिज ठाकुर (दादा) के चारों ओर 3डी स्वर्ण टाइपोग्राफी प्रस्तुति'
        : 'व्यासपीठामागे उभ्या असलेल्या क्षितिज ठाकूर (दादा) यांच्याभोवती ३डी सुवर्ण टायपोग्राफी सादरीकरण'
  };
}
