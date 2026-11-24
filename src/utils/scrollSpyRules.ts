import { RouteId } from '../data/dossier/types';

export interface HomeSectionAnchor {
  route: RouteId;
  sectionId: string;
}

/**
 * Canonical top-to-bottom Homepage section order matching PRIMARY_NAV_MENU left-to-right.
 * Used both for direct top-navbar scrolling and live scroll-spy highlighting.
 */
export const HOME_SECTION_ANCHORS: HomeSectionAnchor[] = [
  { route: 'home', sectionId: 'home-hero' },
  { route: 'about', sectionId: 'home-about' },
  { route: 'leadership', sectionId: 'home-leadership' },
  { route: 'work', sectionId: 'home-work' },
  { route: 'development', sectionId: 'home-development' },
  { route: 'vision', sectionId: 'home-vision' },
  { route: 'elections', sectionId: 'home-elections' },
  { route: 'explore', sectionId: 'home-explore' }
];

export function getHomeSectionIdForRoute(route: RouteId): string | null {
  const match = HOME_SECTION_ANCHORS.find((item) => item.route === route);
  return match ? match.sectionId : null;
}

export interface SectionRectSample {
  route: RouteId;
  top: number;
  bottom: number;
}

/**
 * Pure scroll-spy selector: given viewport-relative top/bottom rects of homepage sections
 * and an anchor threshold (typically headerHeight + 110px), returns which navbar section
 * currently owns the viewport.
 */
export function detectActiveHomeSection(
  samples: SectionRectSample[],
  anchorY = 200,
  scrollY = 0
): RouteId {
  if (samples.length === 0) return 'home';
  if (scrollY < 120) return 'home';

  // Pick the last section whose top has crossed above anchorY
  let active: RouteId = samples[0].route;
  for (const s of samples) {
    if (s.top <= anchorY) {
      active = s.route;
    }
  }
  return active;
}

/**
 * Splits Marathi / Devanagari text into proper grapheme clusters so matras & conjuncts
 * (e.g. ले, दा, क्षि, ति) never break into disconnected Unicode pieces during character reveal.
 */
export function segmentDevanagariGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const seg = new Intl.Segmenter('mr', { granularity: 'grapheme' });
    return Array.from(seg.segment(text), (item) => item.segment);
  }
  return Array.from(text);
}
