import {
  FutureProposalItem,
  JansamparkOfficeRecord,
  Lang,
  LocalizedText,
  MediaItemRecord,
  NewsArticleRecord,
  OfficeVerificationStatus,
  OfficeZone,
  ProjectStatus,
  RouteId
} from '../data/dossier/types';

export const VALID_ROUTES: RouteId[] = [
  'home',
  'about',
  'leadership',
  'organisation',
  'jansampark-karyalay',
  'work',
  'development',
  'vision',
  'elections',
  'news',
  'media',
  'publications',
  'explore',
  'contact',
  'ops',
  'event'
];

export const HOME_SECTION_IDS = [
  'home-hero',
  'home-about',
  'home-videos',
  'home-leadership',
  'home-organisation',
  'home-history',
  'home-work',
  'home-development',
  'home-vision',
  'home-elections',
  'nagarsevak-roster',
  'bva-membership',
  'home-explore'
] as const;

export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

export interface ParsedRoute {
  route: RouteId;
  subTab?: string;
  sectionId?: HomeSectionId;
}

export interface NavigationHistoryEntry {
  route: RouteId;
  subTab?: string;
  returnSectionId?: string;
  scrollY?: number;
}

export const HOME_SECTION_LABELS: Record<HomeSectionId, LocalizedText> = {
  'home-hero': { mr: 'मुख्यपृष्ठ', en: 'Home', hi: 'मुख्य पृष्ठ' },
  'home-about': { mr: 'बविआ परिचय', en: 'About BVA', hi: 'बविआ परिचय' },
  'home-videos': { mr: 'अधिकृत व्हिडिओ संग्रह', en: 'Video Gallery', hi: 'वीडियो गैलरी' },
  'home-leadership': { mr: 'प्रमुख नेतृत्व', en: 'Leadership', hi: 'प्रमुख नेतृत्व' },
  'home-organisation': { mr: 'जनसंपर्क व संघटना', en: 'Organisation', hi: 'संगठन' },
  'home-history': { mr: 'ऐतिहासिक प्रवास', en: 'Historical Milestones', hi: 'ऐतिहासिक यात्रा' },
  'home-work': { mr: 'शिक्षण व कला-क्रीडा', en: 'Education & Kala-Krida', hi: 'शिक्षा एवं कला-क्रीडा' },
  'home-development': { mr: 'वसई–विरार विकास', en: 'Development', hi: 'विकास' },
  'home-vision': { mr: 'भविष्यदृष्टी', en: 'Our Vision', hi: 'हमारा दृष्टिकोण' },
  'home-elections': { mr: 'निवडणुका व शिट्टी चिन्ह', en: 'Elections & Mandate', hi: 'चुनाव एवं जनादेश' },
  'nagarsevak-roster': { mr: '७० बविआ नगरसेवक', en: '70 BVA Nagarsevaks', hi: '70 बविआ नगरसेवक' },
  'bva-membership': { mr: 'बविआ सदस्यत्व', en: 'BVA Membership', hi: 'बविआ सदस्यता' },
  'home-explore': { mr: 'वसई–विरार पर्यटन नकाशा', en: 'Explore Vasai–Virar', hi: 'वसई–विरार पर्यटन' }
};

export function isHomeSectionId(val: string | undefined): val is HomeSectionId {
  return Boolean(val && (HOME_SECTION_IDS as readonly string[]).includes(val));
}

/**
 * Parses URL hash like "#development/surya-water-supply", "#home-work", or path "/explore-vasai-virar"
 * into a strongly typed RouteId + optional subTab + optional Homepage sectionId.
 */
export function parseRouteFromHash(hash: string): ParsedRoute {
  const withoutQuery = hash.split('?')[0] || '';
  const cleaned = withoutQuery.replace(/^#\/?/, '').trim();
  if (!cleaned) return { route: 'home' };
  const segments = cleaned.split('/');
  const rawRoute = segments[0] || '';
  const rawSub = segments[1];
  const opsRestPath = segments.length > 1 ? segments.slice(1).join('/') : undefined;
  const normalized = rawRoute.toLowerCase();

  // Direct homepage section deep-links (e.g. #home-work, #home-leadership, #bva-membership)
  if (isHomeSectionId(normalized)) {
    return { route: 'home', sectionId: normalized };
  }

  // Friendly leader & topic direct aliases
  const leaderAliases: Record<string, string> = {
    'hitendra-thakur': 'hitendra-thakur',
    'kshitij-thakur': 'kshitij-thakur',
    'rajesh-patil': 'rajesh-patil'
  };
  if (leaderAliases[normalized]) {
    return { route: 'leadership', subTab: rawSub || leaderAliases[normalized] };
  }

  const workAliases: Record<string, string> = {
    sports: 'sports',
    'kala-krida': 'sports',
    education: 'education'
  };
  if (workAliases[normalized]) {
    return { route: 'work', subTab: rawSub || workAliases[normalized] };
  }

  // Map friendly & legacy paths gracefully
  const aliasMap: Record<string, RouteId> = {
    history: 'about',
    journey: 'about',
    constituencies: 'elections',
    heritage: 'explore',
    'local-info': 'explore',
    'explore-vasai-virar': 'explore',
    tourism: 'explore',
    events: 'news',
    legal: 'contact',
    offices: 'jansampark-karyalay',
    karyalay: 'jansampark-karyalay',
    jansampark: 'jansampark-karyalay',
    surya: 'development',
    operations: 'ops',
    'ops-centre': 'ops',
    admin: 'ops'
  };

  if (VALID_ROUTES.includes(normalized as RouteId)) {
    return {
      route: normalized as RouteId,
      subTab: normalized === 'ops' || normalized === 'event' ? opsRestPath : rawSub || undefined
    };
  }
  if (aliasMap[normalized]) {
    const mapped = aliasMap[normalized];
    return {
      route: mapped,
      subTab:
        mapped === 'ops' || mapped === 'event'
          ? opsRestPath
          : normalized === 'surya'
            ? rawSub || 'surya-water-supply'
            : rawSub || undefined
    };
  }
  return { route: 'home' };
}

/**
 * Resolves either direct pathnames (e.g. "/jansampark-karyalay", "/explore-vasai-virar", "/ops/wards/VVCMC-W01") or hash routes ("#elections").
 */
export function parseRouteFromLocation(pathname: string, hash: string): ParsedRoute {
  const cleanPath = pathname.replace(/^\/+|\/+$/g, '').trim();
  if (cleanPath && cleanPath !== 'index.html') {
    const fromPath = parseRouteFromHash(cleanPath);
    if (fromPath.route !== 'home' || !hash) {
      return fromPath;
    }
  }
  return parseRouteFromHash(hash);
}

export function buildHashFromRoute(
  route: RouteId,
  subTab?: string,
  sectionId?: string
): string {
  if (route === 'home' && sectionId && isHomeSectionId(sectionId) && sectionId !== 'home-hero') {
    return `/#${sectionId}`;
  }
  if (route === 'ops') {
    const cleanSub = (subTab || '').replace(/^\/+|\/+$/g, '');
    return cleanSub ? `/ops/${cleanSub}` : '/ops';
  }
  if (route === 'event') {
    const cleanSub = (subTab || '').replace(/^\/+|\/+$/g, '');
    return cleanSub ? `/event/${cleanSub}` : '/event';
  }
  if (route === 'jansampark-karyalay') return '/jansampark-karyalay';
  if (route === 'explore' && !subTab) return '/explore-vasai-virar';
  if (route === 'home' && !subTab) return '/#home';
  return subTab ? `/#${route}/${subTab}` : `/#${route}`;
}

/**
 * Pure helper computing the exact history stack entry when navigating from a current view/section.
 */
export function createHistoryReturnEntry(params: {
  currentRoute: RouteId;
  currentSubTab?: string;
  originSectionId?: string;
  scrollY?: number;
}): NavigationHistoryEntry {
  return {
    route: params.currentRoute,
    subTab: params.currentSubTab,
    returnSectionId:
      params.currentRoute === 'home' && params.originSectionId
        ? params.originSectionId
        : undefined,
    scrollY: typeof params.scrollY === 'number' ? Math.max(0, Math.round(params.scrollY)) : undefined
  };
}

export type OfficeSortMode = 'zone' | 'az' | 'za';

/**
 * Pure, unit-tested filtering and sorting for BVA Jansampark Karyalay offices.
 */
export function filterAndSortOffices(
  offices: JansamparkOfficeRecord[],
  params: {
    query?: string;
    zone?: OfficeZone | 'all';
    verificationStatus?: OfficeVerificationStatus | 'all';
    sortBy?: OfficeSortMode;
    lang?: Lang;
  }
): JansamparkOfficeRecord[] {
  const lang = params.lang || 'mr';
  const filtered = offices.filter((office) => {
    if (params.zone && params.zone !== 'all' && office.zone !== params.zone) {
      return false;
    }
    if (
      params.verificationStatus &&
      params.verificationStatus !== 'all' &&
      office.verificationStatus !== params.verificationStatus
    ) {
      return false;
    }
    if (params.query && params.query.trim()) {
      const q = params.query.toLowerCase().trim();
      const hay = [
        office.name.mr,
        office.name.en,
        office.name.hi,
        office.locality.mr,
        office.locality.en,
        office.locality.hi,
        office.address.mr,
        office.address.en,
        office.address.hi,
        office.zone,
        office.zoneLabel.mr,
        office.zoneLabel.hi,
        office.pinCode,
        office.constituency
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (params.sortBy === 'az') {
    return [...filtered].sort((a, b) =>
      (a.name[lang] || a.name.en).localeCompare(b.name[lang] || a.name.en, lang === 'en' ? 'en' : 'mr')
    );
  }
  if (params.sortBy === 'za') {
    return [...filtered].sort((a, b) =>
      (b.name[lang] || b.name.en).localeCompare(a.name[lang] || a.name.en, lang === 'en' ? 'en' : 'mr')
    );
  }
  return filtered;
}

/**
 * Validates Surya Regional Water Supply Scheme MLD breakdown equals 403 MLD.
 */
export function validateSuryaAllocations(data: {
  totalMld: number;
  vvcmcMld: number;
  mbmcMld: number;
  enRouteVillagesMld: number;
}): { isBalanced: boolean; sumMld: number; differenceMld: number } {
  const sumMld = data.vvcmcMld + data.mbmcMld + data.enRouteVillagesMld;
  const differenceMld = data.totalMld - sumMld;
  return {
    isBalanced: differenceMld === 0,
    sumMld,
    differenceMld
  };
}

/**
 * Filters Newsroom articles by category, year, sourceType, and search query.
 */
export function filterDossierNews(
  items: NewsArticleRecord[],
  params: {
    category?: string;
    year?: number | 'all';
    sourceType?: string;
    query?: string;
  }
): NewsArticleRecord[] {
  return items.filter((item) => {
    if (params.category && params.category !== 'all' && item.category !== params.category) {
      return false;
    }
    if (params.year && params.year !== 'all' && item.year !== params.year) {
      return false;
    }
    if (params.sourceType && params.sourceType !== 'all' && item.sourceType !== params.sourceType) {
      return false;
    }
    if (params.query && params.query.trim()) {
      const q = params.query.toLowerCase().trim();
      const hay = [
        item.title.mr,
        item.title.en,
        item.title.hi,
        item.summary.mr,
        item.summary.en,
        item.summary.hi,
        item.publisher
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Filters Media gallery items by category, type, year, and person/query.
 */
export function filterDossierMedia(
  items: MediaItemRecord[],
  params: {
    category?: string;
    year?: string;
    query?: string;
  }
): MediaItemRecord[] {
  return items.filter((item) => {
    if (params.category && params.category !== 'all' && item.category !== params.category) {
      return false;
    }
    if (params.year && params.year !== 'all' && item.year !== params.year) {
      return false;
    }
    if (params.query && params.query.trim()) {
      const q = params.query.toLowerCase().trim();
      const hay = [
        item.title.mr,
        item.title.en,
        item.title.hi,
        item.person,
        item.location.en,
        item.event.en
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/**
 * Filters Vision / Future Proposals by pillar and strict ProjectStatus.
 */
export function filterFutureProposals(
  items: FutureProposalItem[],
  params: {
    pillar?: string;
    status?: ProjectStatus | 'all';
  }
): FutureProposalItem[] {
  return items.filter((item) => {
    if (params.pillar && params.pillar !== 'all' && item.pillar !== params.pillar) {
      return false;
    }
    if (params.status && params.status !== 'all' && item.status !== params.status) {
      return false;
    }
    return true;
  });
}

/**
 * Computes seat-share percentage safely for election displays.
 */
export function computeSeatPercentage(seatsWon: number, totalSeats: number): number {
  if (totalSeats <= 0 || seatsWon < 0) return 0;
  return Number(((seatsWon / totalSeats) * 100).toFixed(1));
}

/**
 * Trilingual text lookup with deterministic fallback order.
 */
export function resolveLocalizedText(text: LocalizedText, lang: Lang): string {
  return text[lang] || text.en || text.mr || text.hi;
}
