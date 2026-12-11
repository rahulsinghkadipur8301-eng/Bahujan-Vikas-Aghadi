import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { ArrowLeft } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);
import { ScrollProgress } from './components/ScrollProgress';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/pwa/OfflineIndicator';
import { AppErrorBoundary } from './components/common/AppErrorBoundary';
import { MembershipEntranceModal } from './components/membership/MembershipEntranceModal';
import { JoinJourneyBottomBanner } from './components/membership/JoinJourneyBottomBanner';
import { HomeView } from './views/HomeView';
import { Lang, RouteId } from './data/dossier/types';
import { shouldShowEntranceMembershipModal } from './utils/membershipBannerRules';

const BVA3DBackground = lazy(() =>
  import('./components/bva3d/BVA3DBackground').then((m) => ({ default: m.BVA3DBackground }))
);
const AboutHistoryView = lazy(() =>
  import('./views/AboutHistoryView').then((m) => ({ default: m.AboutHistoryView }))
);
const LeadershipOrgView = lazy(() =>
  import('./views/LeadershipOrgView').then((m) => ({ default: m.LeadershipOrgView }))
);
const WorkView = lazy(() =>
  import('./views/WorkView').then((m) => ({ default: m.WorkView }))
);
const DevelopmentView = lazy(() =>
  import('./views/DevelopmentView').then((m) => ({ default: m.DevelopmentView }))
);
const VisionView = lazy(() =>
  import('./views/VisionView').then((m) => ({ default: m.VisionView }))
);
const ElectionsView = lazy(() =>
  import('./views/ElectionsView').then((m) => ({ default: m.ElectionsView }))
);
const NewsMediaPubsView = lazy(() =>
  import('./views/NewsMediaPubsView').then((m) => ({ default: m.NewsMediaPubsView }))
);
const ExploreRegionView = lazy(() =>
  import('./views/ExploreRegionView').then((m) => ({ default: m.ExploreRegionView }))
);
const ContactView = lazy(() =>
  import('./views/ContactView').then((m) => ({ default: m.ContactView }))
);
const JansamparkKaryalayView = lazy(() =>
  import('./views/JansamparkKaryalayView').then((m) => ({ default: m.JansamparkKaryalayView }))
);
const OperationsCentreView = lazy(() =>
  import('./views/OperationsCentreView').then((m) => ({ default: m.OperationsCentreView }))
);
const EventPortalView = lazy(() => import('./views/EventPortalView'));
import {
  HOME_SECTION_LABELS,
  NavigationHistoryEntry,
  buildHashFromRoute,
  createHistoryReturnEntry,
  isHomeSectionId,
  parseRouteFromLocation
} from './utils/dossierRules';
import {
  HOME_SECTION_ANCHORS,
  detectActiveHomeSection,
  getHomeSectionIdForRoute
} from './utils/scrollSpyRules';
import { buildRouteTransitionKey } from './utils/motionRules';
import { useCinematicRouteAndScroll } from './hooks/useCinematicRouteAndScroll';

const ROUTE_TITLES: Record<RouteId, { mr: string; en: string; hi: string }> = {
  home: { mr: 'मुख्यपृष्ठ', en: 'Home', hi: 'मुखपृष्ठ' },
  about: { mr: 'बविआ विषयी', en: 'About BVA', hi: 'बविआ परिचय' },
  leadership: { mr: 'नेतृत्व', en: 'Leadership', hi: 'नेतृत्व' },
  organisation: { mr: 'संघटना', en: 'Organisation', hi: 'संगठन' },
  'jansampark-karyalay': { mr: 'जनसंपर्क कार्यालय', en: 'Jansampark Karyalay', hi: 'जनसंपर्क कार्यालय' },
  work: { mr: 'शिक्षण व कला-क्रीडा', en: 'Education & Kala-Krida', hi: 'शिक्षा एवं कला-क्रीडा' },
  development: { mr: 'विकास', en: 'Development', hi: 'विकास' },
  vision: { mr: 'भविष्यदृष्टी', en: 'Vision', hi: 'दृष्टिकोण' },
  elections: { mr: 'निवडणुका', en: 'Elections', hi: 'चुनाव' },
  news: { mr: 'बातम्या', en: 'News', hi: 'समाचार' },
  media: { mr: 'माध्यम संग्रह', en: 'Media', hi: 'मीडिया' },
  publications: { mr: 'प्रकाशने', en: 'Publications', hi: 'प्रकाशन' },
  explore: { mr: 'वसई–विरार पर्यटन नकाशा', en: 'Explore Vasai–Virar', hi: 'वसई–विरार पर्यटन मानचित्र' },
  contact: { mr: 'संपर्क', en: 'Contact', hi: 'संपर्क' },
  ops: { mr: 'सदस्यत्व व्यवस्थापन केंद्र', en: 'BVA Membership Operations Centre', hi: 'सदस्यता संचालन केंद्र' },
  event: { mr: 'बविआ कार्यक्रम उपस्थिती पोर्टल', en: 'BVA Event Attendance Portal', hi: 'बविआ कार्यक्रम उपस्थिति पोर्टल' }
};

export default function App() {
  const [currentLang, setCurrentLang] = useState<Lang>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('bva_lang_pref_v2');
      if (saved === 'en' || saved === 'mr' || saved === 'hi') return saved;
    }
    return 'en';
  });

  const initialParsed =
    typeof window !== 'undefined'
      ? parseRouteFromLocation(window.location.pathname, window.location.hash)
      : { route: 'home' as RouteId };

  const [navState, setNavState] = useState<{ route: RouteId; subTab?: string }>({
    route: initialParsed.route,
    subTab: initialParsed.subTab
  });

  // Tracks whichever homepage section is currently in view so the navbar & mobile bottom bar highlight accurately
  const [activeHomeSection, setActiveHomeSection] = useState<RouteId>('home');
  const pendingScrollSectionRef = useRef<string | null>(initialParsed.sectionId || null);
  const pendingScrollYRef = useRef<number | null>(null);

  // History stack storing exact previous page + sub-section anchor + scrollY for true sub-section Back restoration
  const [routeHistory, setRouteHistory] = useState<NavigationHistoryEntry[]>([]);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [entranceModalDismissed, setEntranceModalDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return !shouldShowEntranceMembershipModal({
      route: initialParsed.route,
      search: window.location.search,
      hash: window.location.hash,
      dismissed: false
    });
  });

  const isEntranceModalOpen =
    !entranceModalDismissed && navState.route !== 'ops' && navState.route !== 'event';

  const lenisRef = useRef<Lenis | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const routeTransitionKey = buildRouteTransitionKey(navState.route, navState.subTab);

  // Subtle cinematic GSAP fade-in on <main> route change + sticky-safe ScrollTrigger scroll choreography
  useCinematicRouteAndScroll(mainRef, routeTransitionKey);

  // Listen for Google Maps Platform Demo Key quota exhaustion events
  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Sync HTML lang attribute and restore public document title when leaving Operations Centre
  useEffect(() => {
    document.documentElement.lang = currentLang;
    if (navState.route !== 'ops' && navState.route !== 'event') {
      document.title =
        currentLang === 'mr'
          ? 'बहुजन विकास आघाडी — अधिकृत संकेतस्थळ | वसई–विरार'
          : 'Bahujan Vikas Aaghadi (BVA) — Official Website | Vasai–Virar';
    }
  }, [currentLang, navState.route]);

  // Guarantee first homepage opens cleanly at top (scrollY = 0) when visiting root without a section hash
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.location.hash && (window.location.pathname === '/' || window.location.pathname === '')) {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  // Lightweight smooth scrolling via Lenis on desktop wheel (native momentum scrolling preserved on iOS/Android touch)
  useEffect(() => {
    if (navState.route === 'event' || navState.route === 'ops') return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches;
    if (prefersReduced || isCoarsePointer) return;

    const lenis = new Lenis({
      duration: 1.0,
      easing: (x) => Math.min(1, 1.001 - Math.pow(2, -10 * x)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1.0
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.off('scroll', ScrollTrigger.update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [navState.route]);

  // Pause Lenis smooth scrolling while the entrance modal is open so the background stays locked
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (isEntranceModalOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [isEntranceModalOpen]);

  const scrollTopImmediate = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const scrollToElementById = useCallback((sectionId: string, immediate = false) => {
    if (sectionId === 'home-hero') {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate, duration: immediate ? 0 : 0.85 });
      } else {
        window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' });
      }
      return;
    }
    const target = document.getElementById(sectionId);
    if (!target) return;
    const headerOffset = window.innerWidth < 640 ? 72 : 82;
    if (lenisRef.current) {
      const lenis = lenisRef.current;
      lenis.scrollTo(target, {
        offset: -headerOffset,
        immediate,
        duration: immediate ? 0 : 0.75,
        onComplete: () => {
          const el = document.getElementById(sectionId);
          if (!el) return;
          const drift = Math.abs(el.getBoundingClientRect().top - headerOffset);
          if (drift > 24) {
            lenis.scrollTo(el, { offset: -headerOffset, immediate: true });
          }
        }
      });
    } else {
      const align = (behavior: ScrollBehavior) => {
        const el = document.getElementById(sectionId);
        if (!el) return;
        const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - headerOffset);
        window.scrollTo({ top, behavior });
      };
      align(immediate ? 'auto' : 'smooth');
      if (!immediate) {
        window.setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el && Math.abs(el.getBoundingClientRect().top - headerOffset) > 24) {
            align('auto');
          }
        }, 520);
      }
    }
  }, []);

  // Route sync for browser Back/Forward & hash navigation (preserves exact sub-section return on popstate!)
  useEffect(() => {
    const syncRoute = (event?: PopStateEvent) => {
      const parsed = parseRouteFromLocation(window.location.pathname, window.location.hash);
      const stateData = (event?.state || window.history.state) as
        | { returnSectionId?: string; scrollY?: number }
        | null;

      if (parsed.route === 'home') {
        if (parsed.sectionId) {
          pendingScrollSectionRef.current = parsed.sectionId;
          pendingScrollYRef.current = null;
        } else if (stateData?.returnSectionId) {
          pendingScrollSectionRef.current = stateData.returnSectionId;
          pendingScrollYRef.current = stateData.scrollY ?? null;
        } else if (typeof stateData?.scrollY === 'number') {
          pendingScrollSectionRef.current = null;
          pendingScrollYRef.current = stateData.scrollY;
        } else {
          pendingScrollSectionRef.current = null;
          pendingScrollYRef.current = 0;
        }
      } else {
        pendingScrollSectionRef.current = null;
        pendingScrollYRef.current = 0;
      }

      setNavState({ route: parsed.route, subTab: parsed.subTab });
    };

    const onPopState = (e: PopStateEvent) => syncRoute(e);
    const onHashChange = () => syncRoute();

    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  // Live Homepage Scroll-Spy: shifts Navbar yellow underline & mobile tab bar to active viewport section
  useEffect(() => {
    if (navState.route !== 'home') return;

    let rafId: number | null = null;
    const measureActiveSection = () => {
      rafId = null;
      const samples = HOME_SECTION_ANCHORS.map((anchor) => {
        const el = document.getElementById(anchor.sectionId);
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return { route: anchor.route, top: rect.top, bottom: rect.bottom };
      }).filter((item): item is { route: RouteId; top: number; bottom: number } => Boolean(item));

      const nextSection = detectActiveHomeSection(samples, 220, window.scrollY);
      setActiveHomeSection((prev) => (prev === nextSection ? prev : nextSection));
    };

    const scheduleMeasure = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(measureActiveSection);
    };

    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });
    scheduleMeasure();

    const refreshTimer = window.setTimeout(() => {
      scheduleMeasure();
    }, 180);

    return () => {
      window.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
      window.clearTimeout(refreshTimer);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [navState.route]);

  // Execute deferred exact sub-section or scrollY restoration whenever Home mounts or returns from a sub-page
  useEffect(() => {
    if (navState.route === 'home') {
      const targetSection = pendingScrollSectionRef.current;
      const targetScrollY = pendingScrollYRef.current;
      if (targetSection || targetScrollY !== null) {
        pendingScrollSectionRef.current = null;
        pendingScrollYRef.current = null;
        const timer = window.setTimeout(() => {
          if (targetSection && document.getElementById(targetSection)) {
            scrollToElementById(targetSection, false);
          } else if (typeof targetScrollY === 'number') {
            if (lenisRef.current) {
              lenisRef.current.scrollTo(targetScrollY, { immediate: true });
            } else {
              window.scrollTo({ top: targetScrollY, behavior: 'auto' });
            }
          }
        }, 90);
        return () => window.clearTimeout(timer);
      }
    }
  }, [navState.route, scrollToElementById]);

  const handleSelectLang = (lang: Lang) => {
    setCurrentLang(lang);
    try {
      localStorage.setItem('bva_lang_pref_v2', lang);
    } catch {
      // ignore storage errors
    }
  };

  const handleNavigate = useCallback(
    (route: RouteId, subTab?: string, originSectionId?: string) => {
      const currentScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
      const inferredSectionId =
        navState.route === 'home'
          ? originSectionId || getHomeSectionIdForRoute(activeHomeSection) || 'home-hero'
          : undefined;

      // Save returnSectionId & scrollY onto the CURRENT browser history entry so browser Back also lands cleanly
      if (typeof window !== 'undefined' && navState.route === 'home') {
        const currentUrl = buildHashFromRoute('home', undefined, inferredSectionId);
        window.history.replaceState(
          { returnSectionId: inferredSectionId, scrollY: currentScrollY },
          '',
          currentUrl
        );
      }

      const historyEntry = createHistoryReturnEntry({
        currentRoute: navState.route,
        currentSubTab: navState.subTab,
        originSectionId: inferredSectionId,
        scrollY: currentScrollY
      });

      if (navState.route !== route || navState.subTab !== subTab) {
        setRouteHistory((hist) => [...hist.slice(-15), historyEntry]);
      }

      setNavState({ route, subTab });

      const nextUrl = buildHashFromRoute(route, subTab);
      const currentUrl = `${window.location.pathname}${window.location.hash}`;
      if (currentUrl !== nextUrl) {
        window.history.pushState({ route, subTab }, '', nextUrl);
      }
      scrollTopImmediate();
    },
    [navState.route, navState.subTab, activeHomeSection, scrollTopImmediate]
  );

  /**
   * Top Navbar & Mobile Bottom Nav Direct Section Redirection:
   * Jumps smoothly to that exact Homepage section AND updates the URL cleanly (/#home-work, /#home-leadership, etc.).
   */
  const handleJumpHomeSection = useCallback(
    (route: RouteId) => {
      const sectionId = getHomeSectionIdForRoute(route);
      if (!sectionId) {
        handleNavigate(route);
        return;
      }

      setActiveHomeSection(route);
      const sectionUrl = buildHashFromRoute('home', undefined, sectionId);

      if (navState.route === 'home') {
        window.history.replaceState({ returnSectionId: sectionId }, '', sectionUrl);
        scrollToElementById(sectionId, false);
      } else {
        const historyEntry = createHistoryReturnEntry({
          currentRoute: navState.route,
          currentSubTab: navState.subTab
        });
        setRouteHistory((hist) => [...hist.slice(-15), historyEntry]);
        pendingScrollSectionRef.current = sectionId;
        pendingScrollYRef.current = null;
        setNavState({ route: 'home' });
        window.history.pushState({ returnSectionId: sectionId }, '', sectionUrl);
      }
    },
    [navState.route, navState.subTab, handleNavigate, scrollToElementById]
  );

  /**
   * Direct redirect from any "71 / 115 · 2026 VVCMC Mandate" trigger straight to the 70 Nagarsevaks Roster (#nagarsevak-roster).
   */
  const handleJumpToNagarsevakRoster = useCallback(() => {
    const targetId = 'nagarsevak-roster';
    if (navState.route === 'home') {
      const rosterUrl = buildHashFromRoute('home', undefined, targetId);
      window.history.replaceState({ returnSectionId: targetId }, '', rosterUrl);
      scrollToElementById(targetId, false);
    } else if (document.getElementById(targetId)) {
      scrollToElementById(targetId, false);
    } else {
      handleNavigate('elections', 'nagarsevaks');
    }
  }, [navState.route, scrollToElementById, handleNavigate]);

  /**
   * Direct redirect to the BVA Membership section (#bva-membership) with the registration tab active.
   */
  const handleJumpToMembership = useCallback(() => {
    setEntranceModalDismissed(true);
    if (navState.route !== 'home') {
      pendingScrollSectionRef.current = 'bva-membership';
      pendingScrollYRef.current = null;
      setNavState({ route: 'home' });
      window.history.pushState(null, '', '/#bva-membership');
    } else {
      window.history.replaceState(null, '', '/#bva-membership');
      // Allow modal scroll-lock & Lenis resume to flush cleanly before scrolling
      window.requestAnimationFrame(() => {
        if (lenisRef.current) {
          lenisRef.current.start();
        }
        scrollToElementById('bva-membership', false);
      });
    }
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent('bva:open-register'));
    }, 120);
  }, [navState.route, scrollToElementById]);

  /**
   * Exact Sub-Section Back-Navigation:
   * Returns directly to the exact Homepage sub-section (e.g. #home-work, #home-leadership) or previous view
   * from which the user opened the sub-page.
   */
  const handleGoBack = useCallback(() => {
    const fallbackSection = getHomeSectionIdForRoute(navState.route) || 'home-hero';
    const previous: NavigationHistoryEntry =
      routeHistory.length > 0
        ? routeHistory[routeHistory.length - 1]
        : { route: 'home', returnSectionId: fallbackSection };

    setRouteHistory((hist) => hist.slice(0, -1));

    if (previous.route === 'home') {
      const targetSection = previous.returnSectionId || fallbackSection;
      pendingScrollSectionRef.current = targetSection;
      pendingScrollYRef.current = previous.scrollY ?? null;
      setNavState({ route: 'home' });
      const prevUrl = buildHashFromRoute('home', undefined, targetSection);
      window.history.replaceState(
        { returnSectionId: targetSection, scrollY: previous.scrollY },
        '',
        prevUrl
      );
    } else {
      pendingScrollSectionRef.current = null;
      pendingScrollYRef.current = previous.scrollY ?? 0;
      setNavState({ route: previous.route, subTab: previous.subTab });
      const prevUrl = buildHashFromRoute(previous.route, previous.subTab);
      window.history.replaceState({ route: previous.route, subTab: previous.subTab }, '', prevUrl);
      scrollTopImmediate();
    }
  }, [navState.route, routeHistory, scrollTopImmediate]);

  const fallbackSectionId = getHomeSectionIdForRoute(navState.route);
  const previousRouteEntry: NavigationHistoryEntry =
    routeHistory.length > 0
      ? routeHistory[routeHistory.length - 1]
      : { route: 'home', returnSectionId: fallbackSectionId || undefined };

  const previousRouteLabel =
    previousRouteEntry.route === 'home' && isHomeSectionId(previousRouteEntry.returnSectionId)
      ? HOME_SECTION_LABELS[previousRouteEntry.returnSectionId][currentLang]
      : ROUTE_TITLES[previousRouteEntry.route][currentLang];

  const renderActiveView = () => {
    switch (navState.route) {
      case 'home':
        return (
          <HomeView
            currentLang={currentLang}
            onNavigate={handleNavigate}
            onJumpToNagarsevakRoster={handleJumpToNagarsevakRoster}
          />
        );
      case 'about':
        return (
          <AboutHistoryView
            currentLang={currentLang}
            initialSubTab={navState.subTab}
            onNavigate={handleNavigate}
          />
        );
      case 'leadership':
        return (
          <LeadershipOrgView
            currentLang={currentLang}
            mode="leadership"
            initialLeaderId={navState.subTab}
            onNavigate={handleNavigate}
          />
        );
      case 'organisation':
        return (
          <LeadershipOrgView
            currentLang={currentLang}
            mode="organisation"
            onNavigate={handleNavigate}
          />
        );
      case 'jansampark-karyalay':
        return <JansamparkKaryalayView currentLang={currentLang} />;
      case 'work':
        return <WorkView currentLang={currentLang} initialSubTab={navState.subTab} />;
      case 'development':
        return (
          <DevelopmentView currentLang={currentLang} initialProjectId={navState.subTab} />
        );
      case 'vision':
        return <VisionView currentLang={currentLang} />;
      case 'elections':
        return (
          <ElectionsView
            currentLang={currentLang}
            initialSubTab={navState.subTab}
            onNavigate={handleNavigate}
          />
        );
      case 'news':
        return (
          <NewsMediaPubsView
            currentLang={currentLang}
            mode="news"
            onNavigate={(r) => handleNavigate(r)}
          />
        );
      case 'media':
        return (
          <NewsMediaPubsView
            currentLang={currentLang}
            mode="media"
            onNavigate={(r) => handleNavigate(r)}
          />
        );
      case 'publications':
        return (
          <NewsMediaPubsView
            currentLang={currentLang}
            mode="publications"
            onNavigate={(r) => handleNavigate(r)}
          />
        );
      case 'explore':
        return <ExploreRegionView currentLang={currentLang} />;
      case 'contact':
        return <ContactView currentLang={currentLang} />;
      default:
        return (
          <HomeView
            currentLang={currentLang}
            onNavigate={handleNavigate}
            onJumpToNagarsevakRoster={handleJumpToNagarsevakRoster}
          />
        );
    }
  };

  if (navState.route === 'ops') {
    return (
      <AppErrorBoundary>
        <Suspense
          fallback={
            <div className="min-h-[100dvh] bg-[#F7F9FC] text-[#10285D] flex flex-col items-center justify-center p-6 text-center">
              <div className="w-10 h-10 rounded-full border-3 border-[#073997] border-t-transparent animate-spin mb-3" />
              <p className="text-sm font-bold tracking-wide">
                Loading BVA Operations Centre…
              </p>
            </div>
          }
        >
          <OperationsCentreView
            initialLang={currentLang === 'mr' ? 'mr' : 'en'}
            subPath={navState.subTab}
            onExitToPublic={() => handleNavigate('home')}
          />
        </Suspense>
        <OfflineIndicator currentLang={currentLang} />
      </AppErrorBoundary>
    );
  }

  if (navState.route === 'event') {
    return (
      <AppErrorBoundary>
        <Suspense
          fallback={
            <div className="min-h-[100dvh] bg-[#0A1B42] text-white flex flex-col items-center justify-center p-6 text-center">
              <div className="w-10 h-10 rounded-full border-3 border-[#FFF033] border-t-transparent animate-spin mb-3" />
              <p className="text-sm font-bold tracking-wide text-[#F2CA52]">
                Loading BVA Event Attendance Portal…
              </p>
            </div>
          }
        >
          <EventPortalView
            subPath={navState.subTab}
            onNavigateSubPath={(nextSubPath) => handleNavigate('event', nextSubPath)}
            onExitToPublic={() => handleNavigate('home')}
          />
        </Suspense>
        <OfflineIndicator currentLang={currentLang} />
      </AppErrorBoundary>
    );
  }

  return (
    <AppErrorBoundary>
    <div className="relative min-h-[100dvh] bg-[#FAF9F5] text-[#0A1B42] flex flex-col font-sans selection:bg-[#FFF033] selection:text-[#0A1B42]">
      {/* ONE Persistent Continuous Full-Viewport 3D Glass Whistle Background (Hero -> Footer, Lazy-Loaded) */}
      <Suspense fallback={null}>
        <BVA3DBackground routeKey={buildRouteTransitionKey(navState.route, navState.subTab)} />
      </Suspense>

      {/* Non-intrusive Google Maps Platform Demo Key Quota Banner */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <ScrollProgress />
      <Navbar
        currentLang={currentLang}
        onSelectLang={handleSelectLang}
        activeRoute={navState.route}
        activeHomeSection={activeHomeSection}
        onNavigate={handleNavigate}
        onJumpHomeSection={handleJumpHomeSection}
      />

      {/* Light Alabaster Sub-Page Back Bar (Restores Exact Origin Sub-Section — Zero Blue Background!) */}
      {navState.route !== 'home' && (
        <div
          data-testid="subpage-back-bar"
          className="relative z-10 w-full bg-[#FAF9F5]/82 border-b border-[#E2E8F0]"
        >
          <div className="bva-container py-2.5 flex items-center justify-between gap-4">
            <button
              type="button"
              data-testid="subpage-back-button"
              onClick={handleGoBack}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-white hover:bg-[#FFF033] text-[#0A1B42] border border-[#0A1B42]/20 hover:border-[#0A1B42] text-xs font-extrabold tracking-wide transition-colors cursor-pointer group shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>
                {currentLang === 'mr'
                  ? `मागे जा · ${previousRouteLabel}`
                  : currentLang === 'hi'
                  ? `वापस जाएं · ${previousRouteLabel}`
                  : `Back to ${previousRouteLabel}`}
              </span>
            </button>

            <span className="text-[11px] font-mono font-semibold text-[#526075] hidden sm:inline">
              {ROUTE_TITLES[navState.route][currentLang]}
            </span>
          </div>
        </div>
      )}

      <main ref={mainRef} data-route={navState.route} className="relative z-10 flex-1 w-full">
        <Suspense
          fallback={
            <div className="bva-container py-16 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-9 h-9 rounded-full border-3 border-[#073997] border-t-transparent animate-spin" />
              <p className="text-sm font-bold text-[#0A1B42] font-marathi">
                {currentLang === 'mr'
                  ? 'पृष्ठ लोड होत आहे…'
                  : currentLang === 'hi'
                  ? 'पृष्ठ लोड हो रहा है…'
                  : 'Loading section…'}
              </p>
            </div>
          }
        >
          {renderActiveView()}
        </Suspense>
      </main>

      <div className="bva-section-divider relative z-10" aria-hidden="true" />

      {/* Bottom Website "Join the Journey" BVA Membership Banner */}
      <JoinJourneyBottomBanner
        currentLang={currentLang}
        onJoinClick={handleJumpToMembership}
      />

      <Footer currentLang={currentLang} onNavigate={handleNavigate} />

      {/* Entrance "Join the Journey" BVA Membership Banner Popup */}
      <MembershipEntranceModal
        open={isEntranceModalOpen}
        currentLang={currentLang}
        onClose={() => setEntranceModalDismissed(true)}
        onJoinClick={handleJumpToMembership}
      />

      {/* iOS & Android Safe-Area Bottom Quick-Nav */}
      <MobileBottomNav
        currentLang={currentLang}
        activeRoute={navState.route}
        activeHomeSection={activeHomeSection}
        onJumpHomeSection={handleJumpHomeSection}
        onJumpMembership={handleJumpToMembership}
        onNavigate={handleNavigate}
      />

      {/* Offline Connectivity Bar + 1-Tap Access to Cached Offline Membership Card */}
      <OfflineIndicator
        currentLang={currentLang}
        onOpenSavedCard={() => {
          setEntranceModalDismissed(true);
          if (navState.route !== 'home') {
            pendingScrollSectionRef.current = 'bva-membership';
            pendingScrollYRef.current = null;
            setNavState({ route: 'home' });
            window.history.pushState(null, '', '/#bva-membership');
          } else {
            window.history.replaceState(null, '', '/#bva-membership');
            scrollToElementById('bva-membership');
          }
          window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent('bva:open-saved-card'));
          }, 120);
        }}
      />
    </div>
    </AppErrorBoundary>
  );
}
