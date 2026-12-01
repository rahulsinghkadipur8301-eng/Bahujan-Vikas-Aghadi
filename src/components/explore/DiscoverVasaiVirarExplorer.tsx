import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  useMap
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  Droplets,
  ExternalLink,
  Landmark,
  Layers,
  List,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minimize2,
  Mountain,
  Navigation,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Trees,
  Waves,
  X
} from 'lucide-react';
import { Lang, t } from '../../data/dossier/types';
import { GoogleMapsEmbedFallback } from '../maps/GoogleMapsEmbedFallback';
import { GoogleMapsCapabilityObserver } from '../maps/GoogleMapsCapabilityObserver';
import {
  GOOGLE_MAPS_ATTRIBUTION_ID,
  hasSessionMapConfigFailed,
  resolveGoogleMapsMapId,
  shouldActivateEmbedFallback,
  shouldRenderAdvancedMarkers
} from '../../utils/googleMapsConfig';
import {
  DESTINATION_CATEGORIES,
  DestinationCategory,
  TourismDestination,
  VASAI_VIRAR_DESTINATIONS,
  filterDestinations,
  getDirectionsUrl,
  getNearbyDestinations
} from '../../data/destinations';
import {
  computeDestinationZoom,
  computeMapTransitionDurationMs,
  easeInOutCubic,
  getCategoryPinStyle,
  pickActiveCardId,
  shouldIgnoreObserverUpdate
} from '../../utils/mapSyncRules';

export interface DiscoverVasaiVirarExplorerProps {
  currentLang: Lang;
  mode: 'embedded' | 'fullpage';
  onOpenFullPage?: () => void;
}

const REGION_DEFAULT_CENTER = { lat: 19.412, lng: 72.812 };
const REGION_DEFAULT_ZOOM = 11.4;
const FAVORITES_STORAGE_KEY = 'bva_tourism_favorites_v1';

// 12 most important verified destinations ordered by regional prominence on top
const FEATURED_EMBEDDED_IDS = [
  'jivdani-mata-temple',
  'vasai-fort',
  'arnala-fort',
  'arnala-beach',
  'tungareshwar-temple',
  'tungareshwar-sanctuary',
  'sopara-stupa',
  'rajodi-beach',
  'st-gonsalo-garcia-vasai',
  'chimaji-appa-memorial',
  'kelva-beach',
  'vajreshwari-temple'
];

type MapMode = 'roadmap' | 'hybrid' | 'terrain';
type MobileExplorerView = 'map' | 'list';

const CategoryIcon: React.FC<{ category: DestinationCategory; className?: string }> = ({
  category,
  className = 'w-3.5 h-3.5'
}) => {
  switch (category) {
    case 'temples':
      return <Sparkles className={className} />;
    case 'beaches':
      return <Waves className={className} />;
    case 'heritage':
      return <Landmark className={className} />;
    case 'nature':
      return <Trees className={className} />;
    case 'waterfalls':
      return <Droplets className={className} />;
    case 'entertainment':
      return <Compass className={className} />;
    case 'nearby':
    default:
      return <MapPin className={className} />;
  }
};

/**
 * Smooth coalesced Google Maps camera controller.
 * Interpolates directly from live center/zoom to the latest active destination over
 * distance-scaled duration (420–850ms) and cancels any prior in-flight animation
 * so rapid scrolling NEVER queues or stutters animations.
 */
const MapCameraController: React.FC<{
  activeDestination: TourismDestination | null;
  resetCounter: number;
}> = ({ activeDestination, resetCounter }) => {
  const map = useMap();
  const rafRef = useRef<number | null>(null);
  const lastTargetKeyRef = useRef<string>('');

  const cancelAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const glideTo = useCallback(
    (targetLat: number, targetLng: number, targetZoom: number) => {
      if (!map) return;
      cancelAnimation();

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const currentCenter = map.getCenter();
      const startLat = currentCenter ? currentCenter.lat() : REGION_DEFAULT_CENTER.lat;
      const startLng = currentCenter ? currentCenter.lng() : REGION_DEFAULT_CENTER.lng;
      const startZoom = map.getZoom() ?? REGION_DEFAULT_ZOOM;

      if (prefersReducedMotion) {
        map.setCenter({ lat: targetLat, lng: targetLng });
        map.setZoom(targetZoom);
        return;
      }

      const durationMs = computeMapTransitionDurationMs(
        { lat: startLat, lng: startLng },
        { lat: targetLat, lng: targetLng }
      );
      const startTime = performance.now();

      const step = (now: number) => {
        const rawT = Math.min(1, (now - startTime) / durationMs);
        const eased = easeInOutCubic(rawT);

        const nextLat = startLat + (targetLat - startLat) * eased;
        const nextLng = startLng + (targetLng - startLng) * eased;
        const nextZoom = startZoom + (targetZoom - startZoom) * eased;

        map.moveCamera({
          center: { lat: nextLat, lng: nextLng },
          zoom: nextZoom
        });

        if (rawT < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [map, cancelAnimation]
  );

  useEffect(() => {
    if (!map || !activeDestination) return;
    if (
      activeDestination.coordinateStatus !== 'verified' ||
      typeof activeDestination.lat !== 'number' ||
      typeof activeDestination.lng !== 'number'
    ) {
      return;
    }
    const targetKey = `${activeDestination.id}:${activeDestination.lat}:${activeDestination.lng}`;
    if (lastTargetKeyRef.current === targetKey) return;
    lastTargetKeyRef.current = targetKey;

    const targetZoom = computeDestinationZoom(
      activeDestination.category,
      activeDestination.outsideMunicipalLimits
    );
    glideTo(activeDestination.lat, activeDestination.lng, targetZoom);
  }, [map, activeDestination, glideTo]);

  useEffect(() => {
    if (!map || resetCounter === 0) return;
    lastTargetKeyRef.current = '';
    glideTo(REGION_DEFAULT_CENTER.lat, REGION_DEFAULT_CENTER.lng, REGION_DEFAULT_ZOOM);
  }, [map, resetCounter, glideTo]);

  useEffect(() => cancelAnimation, [cancelAnimation]);

  return null;
};

export const DiscoverVasaiVirarExplorer: React.FC<DiscoverVasaiVirarExplorerProps> = ({
  currentLang,
  mode,
  onOpenFullPage
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const mapId = resolveGoogleMapsMapId(import.meta.env.VITE_GOOGLE_MAPS_MAP_ID);

  const [activeCategory, setActiveCategory] = useState<DestinationCategory | 'all' | 'saved'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDestinationId, setActiveDestinationId] = useState<string>('jivdani-mata-temple');
  const [showAllEmbedded, setShowAllEmbedded] = useState<boolean>(false);
  const [mapMode, setMapMode] = useState<MapMode>('roadmap');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resetCounter, setResetCounter] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [advancedMarkersAvailable, setAdvancedMarkersAvailable] = useState(false);
  const [mapConfigFailed, setMapConfigFailed] = useState<boolean>(() =>
    hasSessionMapConfigFailed()
  );
  // Automatic scroll-to-map synchronization is always active so map pointing happens seamlessly
  const scrollSyncEnabled = true;

  const useEmbedFallback = shouldActivateEmbedFallback({
    apiKey,
    hasConfigFailure: mapConfigFailed
  });
  const canRenderAdvancedMarkers = shouldRenderAdvancedMarkers({
    isMapReady,
    isAdvancedMarkersAvailable: advancedMarkersAvailable,
    hasConfigFailure: mapConfigFailed
  });
  const handleMapConfigFailure = useCallback(() => {
    setMapConfigFailed(true);
  }, []);

  // Responsive single-mount viewport detection so only ONE GoogleMap/APIProvider mounts at a time
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );
  // Mobile explorer view switcher (Sticky Map + Scroll-Synced Places vs Full Places List) — zero nested scroll traps
  const [mobileView, setMobileView] = useState<MobileExplorerView>('map');
  const [mobileShowAll, setMobileShowAll] = useState<boolean>(false);
  const mobileMapAnchorRef = useRef<HTMLDivElement | null>(null);
  const mobileStickyMapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktopViewport(e.matches);
    setIsDesktopViewport(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Local-only Saved places (localStorage — no backend/auth)
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const mapShellRef = useRef<HTMLDivElement | null>(null);
  const cardNodeMapRef = useRef<Record<string, HTMLElement | null>>({});
  const visibilityMapRef = useRef<Map<string, number>>(new Map());
  const observerDebounceRef = useRef<number | null>(null);
  const hoverDebounceRef = useRef<number | null>(null);
  const programmaticScrollLockUntilRef = useRef<number>(0);

  const toggleFavorite = useCallback((id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const filteredDestinations = useMemo(
    () =>
      filterDestinations(VASAI_VIRAR_DESTINATIONS, {
        category: activeCategory,
        query: searchQuery,
        savedIds
      }),
    [activeCategory, searchQuery, savedIds]
  );

  // In embedded homepage mode with default filters, show the 14 curated visual destinations
  // so homepage scroll remains brisk, with a one-click toggle to reveal all 63 right in place.
  const displayedDestinations = useMemo(() => {
    if (
      mode === 'embedded' &&
      !showAllEmbedded &&
      activeCategory === 'all' &&
      !searchQuery.trim()
    ) {
      const featuredSet = new Set(FEATURED_EMBEDDED_IDS);
      const curated = FEATURED_EMBEDDED_IDS.map((id) =>
        filteredDestinations.find((d) => d.id === id)
      ).filter((d): d is TourismDestination => Boolean(d));
      // If activeDestinationId is outside curated (e.g. user clicked another pin on the map), keep it visible
      const activeExtra = filteredDestinations.find(
        (d) => d.id === activeDestinationId && !featuredSet.has(d.id)
      );
      return activeExtra ? [activeExtra, ...curated] : curated;
    }
    return filteredDestinations;
  }, [mode, showAllEmbedded, activeCategory, searchQuery, filteredDestinations, activeDestinationId]);

  const mappableDestinations = useMemo(
    () =>
      filteredDestinations
        .filter(
          (d) =>
            d.coordinateStatus === 'verified' &&
            typeof d.lat === 'number' &&
            typeof d.lng === 'number'
        )
        .sort((a, b) => (b.lat ?? 0) - (a.lat ?? 0)),
    [filteredDestinations]
  );

  const activeDestination = useMemo(
    () =>
      VASAI_VIRAR_DESTINATIONS.find((d) => d.id === activeDestinationId) ||
      displayedDestinations[0] ||
      VASAI_VIRAR_DESTINATIONS[0],
    [activeDestinationId, displayedDestinations]
  );

  const nearbyVerified = useMemo(
    () =>
      activeDestination
        ? getNearbyDestinations(activeDestination, VASAI_VIRAR_DESTINATIONS, 4)
        : [],
    [activeDestination]
  );

  // Keep activeDestinationId aligned when filter excludes current selection
  useEffect(() => {
    if (
      filteredDestinations.length > 0 &&
      !filteredDestinations.some((d) => d.id === activeDestinationId)
    ) {
      programmaticScrollLockUntilRef.current = Date.now() + 600;
      setActiveDestinationId(filteredDestinations[0].id);
    }
  }, [filteredDestinations, activeDestinationId]);

  // =========================================================================
  // SCROLL-SYNCHRONIZED INTERSECTION OBSERVER (Desktop + Sticky Mobile Map)
  // Natural document scroll pins active places on the map and releases cleanly
  // to normal page scroll once the Explore list finishes.
  // =========================================================================
  const mobileVisibleDestinations = useMemo(() => {
    const ordered = (() => {
      if (activeCategory === 'all' && !searchQuery.trim()) {
        const featuredSet = new Set(FEATURED_EMBEDDED_IDS);
        const featured = FEATURED_EMBEDDED_IDS.map((id) =>
          filteredDestinations.find((d) => d.id === id)
        ).filter((d): d is TourismDestination => Boolean(d));
        const rest = filteredDestinations.filter((d) => !featuredSet.has(d.id));
        return [...featured, ...rest];
      }
      return filteredDestinations;
    })();

    if (mobileView === 'list') {
      return mobileShowAll ? ordered : ordered.slice(0, 18);
    }
    return mobileShowAll ? ordered : ordered.slice(0, 10);
  }, [mobileView, mobileShowAll, activeCategory, searchQuery, filteredDestinations]);

  useEffect(() => {
    const mobileScrollSyncActive = !isDesktopViewport && mobileView === 'map';
    if (typeof window === 'undefined' || !scrollSyncEnabled || (!isDesktopViewport && !mobileScrollSyncActive)) {
      return;
    }

    const activeList = isDesktopViewport ? displayedDestinations : mobileVisibleDestinations;
    visibilityMapRef.current.clear();

    const evaluateActiveCardOnReadingLine = () => {
      if (shouldIgnoreObserverUpdate(Date.now(), programmaticScrollLockUntilRef.current)) {
        return;
      }
      let readingLineY = window.innerHeight * 0.38;
      let minTopVisible = 80;
      if (mobileScrollSyncActive) {
        const stickyRect = mobileStickyMapRef.current?.getBoundingClientRect();
        const stickyBottom = stickyRect ? stickyRect.bottom : window.innerHeight * 0.48;
        readingLineY = Math.min(window.innerHeight - 100, stickyBottom + 48);
        minTopVisible = Math.max(60, stickyBottom - 16);
      }

      const samples: { id: string; top: number; bottom: number; isIntersecting: boolean }[] = [];

      for (const dest of activeList) {
        const el = cardNodeMapRef.current[dest.id];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom > minTopVisible && rect.top < window.innerHeight - 56) {
          samples.push({
            id: dest.id,
            top: rect.top,
            bottom: rect.bottom,
            isIntersecting: true
          });
        }
      }

      const nextId = pickActiveCardId(samples, readingLineY);
      if (nextId) {
        setActiveDestinationId((prev) => (prev === nextId ? prev : nextId));
      }
    };

    const scheduleEvaluation = () => {
      if (observerDebounceRef.current !== null) {
        window.clearTimeout(observerDebounceRef.current);
      }
      observerDebounceRef.current = window.setTimeout(evaluateActiveCardOnReadingLine, 45);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (shouldIgnoreObserverUpdate(Date.now(), programmaticScrollLockUntilRef.current)) {
          return;
        }
        for (const entry of entries) {
          const cardId = (entry.target as HTMLElement).dataset.destCardId;
          if (!cardId) continue;
          if (entry.isIntersecting) {
            visibilityMapRef.current.set(cardId, entry.intersectionRatio);
          } else {
            visibilityMapRef.current.delete(cardId);
          }
        }
        scheduleEvaluation();
      },
      {
        root: null,
        rootMargin: mobileScrollSyncActive ? '-38% 0px -18% 0px' : '-18% 0px -40% 0px',
        threshold: [0.1, 0.35, 0.65]
      }
    );

    const nodes = activeList
      .map((d) => cardNodeMapRef.current[d.id])
      .filter((el): el is HTMLElement => Boolean(el));
    for (const el of nodes) {
      observer.observe(el);
    }

    let scrollRaf: number | null = null;
    const onScroll = () => {
      if (scrollRaf !== null) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = null;
        scheduleEvaluation();
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    scheduleEvaluation();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (scrollRaf !== null) {
        window.cancelAnimationFrame(scrollRaf);
      }
      if (observerDebounceRef.current !== null) {
        window.clearTimeout(observerDebounceRef.current);
      }
    };
  }, [displayedDestinations, mobileVisibleDestinations, scrollSyncEnabled, isDesktopViewport, mobileView]);

  const scrollMobileMapIntoView = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.setTimeout(() => {
      const target = mobileMapAnchorRef.current || mapShellRef.current;
      if (!target) return;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 88);
      window.scrollTo({ top, behavior: 'smooth' });
    }, 60);
  }, []);

  const handleCardSelect = useCallback(
    (dest: TourismDestination) => {
      if (hoverDebounceRef.current !== null) {
        window.clearTimeout(hoverDebounceRef.current);
        hoverDebounceRef.current = null;
      }
      programmaticScrollLockUntilRef.current = Date.now() + 750;
      setActiveDestinationId(dest.id);
      if (!isDesktopViewport && mobileView !== 'map') {
        setMobileView('map');
        scrollMobileMapIntoView();
      }
    },
    [isDesktopViewport, mobileView, scrollMobileMapIntoView]
  );

  // Mouse-pointer auto-pointing: wherever the user points on a place card, Google Maps smoothly glides there
  const handleCardHover = useCallback(
    (dest: TourismDestination) => {
      if (!isDesktopViewport) return;
      if (hoverDebounceRef.current !== null) {
        window.clearTimeout(hoverDebounceRef.current);
      }
      hoverDebounceRef.current = window.setTimeout(() => {
        hoverDebounceRef.current = null;
        programmaticScrollLockUntilRef.current = Date.now() + 650;
        setActiveDestinationId((prev) => (prev === dest.id ? prev : dest.id));
      }, 65);
    },
    [isDesktopViewport]
  );

  useEffect(() => {
    return () => {
      if (hoverDebounceRef.current !== null) {
        window.clearTimeout(hoverDebounceRef.current);
      }
    };
  }, []);

  const handlePinClick = useCallback(
    (dest: TourismDestination) => {
      programmaticScrollLockUntilRef.current = Date.now() + 1050;
      setActiveDestinationId(dest.id);

      // On desktop split-screen, also reverse-scroll the left directory to the clicked pin's card
      if (isDesktopViewport) {
        if (mode === 'embedded' && !displayedDestinations.some((d) => d.id === dest.id)) {
          setShowAllEmbedded(true);
        }

        window.setTimeout(() => {
          const node = cardNodeMapRef.current[dest.id];
          if (node) {
            node.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 60);
      }
    },
    [mode, displayedDestinations, isDesktopViewport]
  );

  const handleResetMap = () => {
    programmaticScrollLockUntilRef.current = Date.now() + 900;
    setResetCounter((c) => c + 1);
  };

  const handleClearFilters = () => {
    setActiveCategory('all');
    setSearchQuery('');
  };

  const handleToggleFullscreen = () => {
    if (!mapShellRef.current) return;
    if (!document.fullscreenElement) {
      mapShellRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleCopyLocation = async (dest: TourismDestination) => {
    const coordsText =
      dest.coordinateStatus === 'verified' && dest.lat && dest.lng
        ? `${dest.lat.toFixed(5)}, ${dest.lng.toFixed(5)}`
        : '';
    const text = `${t(dest.name, currentLang)} — ${t(dest.address, currentLang)}${
      coordsText ? ` (${coordsText})` : ''
    }\n${getDirectionsUrl(dest, currentLang)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(dest.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // clipboard fallback ignored
    }
  };

  const handleShareDestination = async (dest: TourismDestination) => {
    const url = getDirectionsUrl(dest, currentLang);
    const title = t(dest.name, currentLang);
    const text = `${title} — ${t(dest.locality, currentLang)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        setSharedId(dest.id);
        setTimeout(() => setSharedId(null), 2000);
        return;
      } catch {
        // cancelled
      }
    }
    handleCopyLocation(dest);
  };

  // Compact horizontal card specifically tailored for narrow mobile viewports (easy scanning + 44px tap targets)
  const renderMobileDestinationCard = (dest: TourismDestination, index: number) => {
    const isActive = activeDestination?.id === dest.id;
    const isSaved = savedIds.includes(dest.id);
    const pinStyle = getCategoryPinStyle(dest.category);

    return (
      <article
        key={dest.id}
        ref={(el) => {
          cardNodeMapRef.current[dest.id] = el;
        }}
        data-testid={`destination-card-${dest.id}`}
        data-dest-card-id={dest.id}
        data-active={isActive ? 'true' : 'false'}
        className={`relative rounded-2xl border transition-all overflow-hidden ${
          isActive
            ? 'border-[#073997] bg-[#F3F7FF] shadow-md ring-2 ring-[#073997]/20'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex items-stretch gap-3 p-2.5">
          {/* Square Thumbnail */}
          <button
            type="button"
            onClick={() => handleCardSelect(dest)}
            className="relative w-[84px] h-[84px] rounded-xl shrink-0 overflow-hidden bg-[#0D214F] cursor-pointer text-left block"
            aria-label={`Locate ${t(dest.name, currentLang)} on map`}
          >
            {dest.imageSrc ? (
              <img
                src={dest.imageSrc}
                alt={t(dest.name, currentLang)}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            ) : (
              <div
                className="w-full h-full flex flex-col justify-between p-2 text-white"
                style={{
                  background: `linear-gradient(150deg, ${pinStyle.colorHex} 0%, #09183B 100%)`
                }}
              >
                <span className="w-6 h-6 rounded-md bg-white/15 flex items-center justify-center text-[#FFEB00]">
                  <CategoryIcon category={dest.category} className="w-3.5 h-3.5" />
                </span>
                <span className="text-[9px] font-mono uppercase tracking-wider text-white/85 tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>
            )}
            <span
              className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full border border-white shadow flex items-center justify-center text-white"
              style={{ backgroundColor: pinStyle.colorHex }}
              aria-hidden="true"
            >
              <CategoryIcon category={dest.category} className="w-2.5 h-2.5" />
            </span>
          </button>

          {/* Text & Actions */}
          <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5 pr-7">
            <button
              type="button"
              onClick={() => handleCardSelect(dest)}
              className="text-left block w-full cursor-pointer space-y-0.5"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider truncate">
                <span style={{ color: pinStyle.colorHex }} className="shrink-0">
                  {categoryLabelFor(dest.category)}
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-slate-500 truncate">{t(dest.locality, currentLang)}</span>
              </div>
              <h3 className="text-[13.5px] font-black text-[#10285D] font-marathi leading-snug line-clamp-1">
                {t(dest.name, currentLang)}
              </h3>
              <p className="text-[11px] text-slate-600 leading-snug line-clamp-1">
                {t(dest.summary, currentLang)}
              </p>
            </button>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleCardSelect(dest)}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#073997] cursor-pointer"
              >
                <MapPin className="w-3 h-3" />
                <span>
                  {isActive
                    ? currentLang === 'mr'
                      ? 'नकाशावर सक्रिय'
                      : currentLang === 'hi'
                      ? 'मानचित्र पर सक्रिय'
                      : 'On Map'
                    : currentLang === 'mr'
                    ? 'नकाशावर पहा'
                    : currentLang === 'hi'
                    ? 'मानचित्र पर देखें'
                    : 'Show on Map'}
                </span>
              </button>

              <a
                href={getDirectionsUrl(dest, currentLang)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-[#073997]"
              >
                <Navigation className="w-3 h-3 text-[#073997]" />
                <span>
                  {currentLang === 'mr' ? 'मार्ग' : currentLang === 'hi' ? 'मार्ग' : 'Directions'}
                </span>
              </a>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(dest.id);
          }}
          aria-label={
            isSaved
              ? `Remove ${t(dest.name, currentLang)} from saved places`
              : `Save ${t(dest.name, currentLang)}`
          }
          aria-pressed={isSaved}
          className={`absolute top-2.5 right-2.5 p-1.5 rounded-lg transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[#073997] text-[#FFEB00]'
              : 'bg-slate-100 text-slate-500 hover:text-[#073997]'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </article>
    );
  };

  const categoryLabelFor = (cat: DestinationCategory): string => {
    const meta = DESTINATION_CATEGORIES.find((c) => c.id === cat);
    return meta ? t(meta.label, currentLang) : cat;
  };

  // =========================================================================
  // DIRECTORY CARD RENDERER (Photo lives here ONLY — never repeated in drawer)
  // =========================================================================
  const renderDirectoryCard = (
    dest: TourismDestination,
    index: number,
    trackScrollRef = false
  ) => {
    const isActive = activeDestination?.id === dest.id;
    const isSaved = savedIds.includes(dest.id);
    const pinStyle = getCategoryPinStyle(dest.category);

    return (
      <article
        key={dest.id}
        ref={
          trackScrollRef
            ? (el) => {
                cardNodeMapRef.current[dest.id] = el;
              }
            : undefined
        }
        data-testid={`destination-card-${dest.id}`}
        data-dest-card-id={trackScrollRef ? dest.id : undefined}
        data-active={isActive ? 'true' : 'false'}
        onMouseEnter={() => handleCardHover(dest)}
        onFocus={() => handleCardHover(dest)}
        className={`group relative rounded-2xl border transition-all duration-300 overflow-hidden ${
          isActive
            ? 'border-[#073997] bg-[#F3F7FF] shadow-md ring-2 ring-[#073997]/15'
            : 'border-slate-200 bg-white hover:border-[#073997]/55 hover:shadow-sm'
        }`}
      >
        <div className="flex flex-col sm:flex-row">
          {/* Card Visual: Unique Verified Photograph OR Editorial Cartographic Stamp */}
          <button
            type="button"
            onClick={() => handleCardSelect(dest)}
            className="sm:w-36 md:w-40 aspect-[16/10] sm:aspect-auto sm:min-h-[146px] shrink-0 overflow-hidden bg-[#0D214F] relative cursor-pointer text-left block"
            aria-label={`Locate ${t(dest.name, currentLang)} on map`}
          >
            {dest.imageSrc ? (
              <>
                <img
                  src={dest.imageSrc}
                  alt={t(dest.name, currentLang)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1B42]/70 via-transparent to-transparent" />
              </>
            ) : (
              <div
                className="w-full h-full flex flex-col justify-between p-3 text-white"
                style={{
                  background: `linear-gradient(150deg, ${pinStyle.colorHex} 0%, #09183B 100%)`
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="w-7 h-7 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center text-[#FFEB00]">
                    <CategoryIcon category={dest.category} className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[9px] font-mono uppercase tracking-widest text-white/75 tabular-nums">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#FFEB00]">
                    {categoryLabelFor(dest.category)}
                  </p>
                  {dest.coordinateStatus === 'verified' && dest.lat && dest.lng && (
                    <p className="text-[9px] font-mono text-white/80 tabular-nums">
                      {dest.lat.toFixed(3)}°N · {dest.lng.toFixed(3)}°E
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Category Color Dot + Verified Pin Marker */}
            <span
              className="absolute top-2 left-2 w-6 h-6 rounded-full border-2 border-white shadow-md flex items-center justify-center text-white"
              style={{ backgroundColor: pinStyle.colorHex }}
              aria-hidden="true"
            >
              <CategoryIcon category={dest.category} className="w-3 h-3" />
            </span>

            {isActive && (
              <span className="absolute bottom-2 left-2 text-[9px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#FFEB00] text-[#10285D] shadow">
                {currentLang === 'mr' ? 'नकाशावर सक्रिय' : 'ON MAP'}
              </span>
            )}
          </button>

          {/* Editorial Metadata & Actions */}
          <div className="flex-1 min-w-0 p-4 flex flex-col justify-between gap-2.5">
            <div className="space-y-1.5 pr-8">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono font-bold uppercase tracking-wider">
                <span style={{ color: pinStyle.colorHex }}>{categoryLabelFor(dest.category)}</span>
                <span className="text-slate-300">/</span>
                <span className="text-slate-500 truncate">{t(dest.locality, currentLang)}</span>
                {dest.outsideMunicipalLimits && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="text-amber-700">
                      {currentLang === 'mr' ? 'VVCMC बाहेर' : 'Outside VVCMC'}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleCardSelect(dest)}
                className="text-left cursor-pointer block w-full"
              >
                <h3 className="text-sm sm:text-base font-black text-[#10285D] group-hover:text-[#073997] font-marathi leading-snug transition-colors">
                  {t(dest.name, currentLang)}
                </h3>
              </button>

              <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                {t(dest.summary, currentLang)}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => handleCardSelect(dest)}
                className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#073997] hover:text-[#10285D] cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[#073997]" />
                <span>{currentLang === 'mr' ? 'नकाशावर पहा' : currentLang === 'hi' ? 'मानचित्र पर देखें' : 'Show on Map'}</span>
              </button>

              <a
                href={getDirectionsUrl(dest, currentLang)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-[#073997]"
              >
                <Navigation className="w-3 h-3 text-[#073997]" />
                <span>{currentLang === 'mr' ? 'मार्ग' : 'Directions'}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bookmark Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(dest.id);
          }}
          aria-label={
            isSaved
              ? `Remove ${t(dest.name, currentLang)} from saved places`
              : `Save ${t(dest.name, currentLang)}`
          }
          aria-pressed={isSaved}
          className={`absolute top-3 right-3 p-1.5 rounded-lg transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[#073997] text-[#FFEB00] shadow-xs'
              : 'bg-slate-100/90 text-slate-500 hover:text-[#073997] hover:bg-slate-200/80'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </article>
    );
  };

  // =========================================================================
  // BORDERED ACTIVE LOCATION STRIP BELOW THE MAP (Never covers the map!)
  // =========================================================================
  const renderBelowMapLocationBorder = (dest: TourismDestination) => {
    const isSaved = savedIds.includes(dest.id);
    const pinStyle = getCategoryPinStyle(dest.category);
    const directionsUrl = getDirectionsUrl(dest, currentLang);

    return (
      <div
        role="region"
        data-testid="map-below-location-strip"
        aria-label={`Selected location: ${t(dest.name, currentLang)}`}
        className="rounded-2xl bg-white border-2 border-[#073997]/25 border-t-[3px] border-t-[#073997] shadow-sm px-4 py-3.5 sm:px-5 sm:py-4 space-y-2.5 transition-all"
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="min-w-0 space-y-1 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono font-bold uppercase tracking-wider">
              <span className="inline-flex items-center gap-1" style={{ color: pinStyle.colorHex }}>
                <CategoryIcon category={dest.category} className="w-3 h-3" />
                <span>{categoryLabelFor(dest.category)}</span>
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500">{t(dest.locality, currentLang)}</span>
              {dest.coordinateStatus === 'verified' && dest.lat && dest.lng && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="text-emerald-700 inline-flex items-center gap-1 tabular-nums">
                    <ShieldCheck className="w-3 h-3" />
                    {dest.lat.toFixed(4)}°N, {dest.lng.toFixed(4)}°E
                  </span>
                </>
              )}
            </div>

            <h3 className="text-base sm:text-lg font-black text-[#10285D] font-marathi leading-snug">
              {t(dest.name, currentLang)}
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#073997] shrink-0 mt-0.5" />
              <span>{t(dest.address, currentLang)}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#073997] hover:bg-[#10285D] text-white text-xs font-extrabold uppercase tracking-wider transition-colors shadow-xs"
            >
              <Navigation className="w-3.5 h-3.5 text-[#FFEB00]" />
              <span>
                {currentLang === 'mr'
                  ? 'Google Maps मार्ग'
                  : currentLang === 'hi'
                  ? 'Google Maps मार्ग'
                  : 'Directions'}
              </span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>

            <button
              type="button"
              onClick={() => toggleFavorite(dest.id)}
              aria-pressed={isSaved}
              aria-label={isSaved ? 'Remove from saved' : 'Save place'}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#073997] text-[#FFEB00] border-[#073997]'
                  : 'bg-[#F5F7FC] text-[#10285D] border-slate-200 hover:border-[#073997]'
              }`}
              title={isSaved ? 'Saved' : 'Save'}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => handleCopyLocation(dest)}
              aria-label="Copy location details"
              className="p-2 rounded-xl bg-[#F5F7FC] hover:bg-slate-200/70 border border-slate-200 text-[#10285D] cursor-pointer transition-colors"
              title={currentLang === 'mr' ? 'स्थान कॉपी करा' : 'Copy Location'}
            >
              {copiedId === dest.id ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleShareDestination(dest)}
              aria-label="Share destination"
              className="p-2 rounded-xl bg-[#F5F7FC] hover:bg-slate-200/70 border border-slate-200 text-[#10285D] cursor-pointer transition-colors"
              title={currentLang === 'mr' ? 'शेअर करा' : 'Share'}
            >
              {sharedId === dest.id ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Concise Best Time + Nearby Quick Pins */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <p className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#B59238] shrink-0" />
            <span>
              <strong className="text-[#10285D]">
                {currentLang === 'mr'
                  ? 'उत्तम वेळ:'
                  : currentLang === 'hi'
                  ? 'उत्तम समय:'
                  : 'Best Time:'}
              </strong>{' '}
              {t(dest.bestTimeToVisit, currentLang)}
            </span>
          </p>

          {nearbyVerified.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                {currentLang === 'mr' ? 'जवळचे:' : currentLang === 'hi' ? 'नज़दीकी:' : 'Nearby:'}
              </span>
              {nearbyVerified.slice(0, 2).map(({ destination: nb, distanceKm }) => (
                <button
                  key={nb.id}
                  type="button"
                  onClick={() => handlePinClick(nb)}
                  className="px-2 py-0.5 rounded-lg border border-slate-200 hover:border-[#073997] bg-[#F7F9FD] text-[10px] font-bold text-[#10285D] hover:text-[#073997] cursor-pointer transition-colors"
                >
                  {t(nb.name, currentLang)} · {distanceKm} km
                </button>
              ))}
            </div>
          )}
        </div>

        {dest.visitorAdvisory && (
          <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200/80 rounded-xl px-3 py-2 flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>{t(dest.visitorAdvisory, currentLang)}</span>
          </p>
        )}
      </div>
    );
  };

  // =========================================================================
  // INTERACTIVE GOOGLE MAP SURFACE (100% Unobstructed — No Floating Info Card)
  // =========================================================================
  const renderGoogleMapSurface = (hideFloatingControls = false) => (
    <div
      ref={mapShellRef}
      data-testid="discover-google-map"
      data-active-destination={activeDestination?.id || ''}
      className="relative w-full h-full bg-[#DCE6F5] rounded-2xl overflow-hidden border border-slate-200 shadow-lg"
    >
      {/* Top Floating Map Controls Bar (Desktop only — mobile renders controls cleanly ABOVE the map so zero map pixels are blocked) */}
      {!hideFloatingControls && (
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#10285D]/92 backdrop-blur-md text-white shadow-md border border-white/15 text-[11px] font-bold">
          <MapPin className="w-3.5 h-3.5 text-[#FFEB00] shrink-0" />
          <span className="tabular-nums whitespace-nowrap">
            {mappableDestinations.length}{' '}
            {currentLang === 'mr'
              ? 'प्रमाणित पिन'
              : currentLang === 'hi'
              ? 'सत्यापित पिन'
              : 'Verified Pins'}
          </span>
          <span
            data-testid="scroll-sync-indicator"
            className="hidden lg:inline-flex items-center gap-1.5 ml-1 pl-2.5 border-l border-white/20 text-[10px] font-mono font-bold uppercase tracking-wider text-[#FFEB00] whitespace-nowrap"
          >
            <span
              className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
              aria-hidden="true"
            />
            <span>
              {currentLang === 'mr'
                ? 'माउस व स्क्रोल नकाशा समन्वय'
                : currentLang === 'hi'
                ? 'माउस व स्क्रॉल मानचित्र समन्वय'
                : 'Hover & Scroll Map Sync'}
            </span>
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <div
            className="inline-flex items-center rounded-xl bg-[#10285D]/92 backdrop-blur-md p-0.5 text-[11px] font-bold shadow-md border border-white/15"
            role="group"
            aria-label="Map View Type"
          >
            {(
              [
                {
                  id: 'roadmap',
                  label:
                    currentLang === 'mr' ? 'नकाशा' : currentLang === 'hi' ? 'मानचित्र' : 'Map',
                  Icon: MapIcon
                },
                {
                  id: 'hybrid',
                  label:
                    currentLang === 'mr'
                      ? 'उपग्रह'
                      : currentLang === 'hi'
                      ? 'उपग्रह'
                      : 'Satellite',
                  Icon: Layers
                },
                {
                  id: 'terrain',
                  label:
                    currentLang === 'mr'
                      ? 'भूप्रदेश'
                      : currentLang === 'hi'
                      ? 'भूभाग'
                      : 'Terrain',
                  Icon: Mountain
                }
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMapMode(id)}
                aria-pressed={mapMode === id}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors inline-flex items-center gap-1 whitespace-nowrap ${
                  mapMode === id
                    ? 'bg-[#FFEB00] text-[#10285D]'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetMap}
            aria-label="Reset map region view"
            className="p-2 rounded-xl bg-[#10285D]/92 hover:bg-[#073997] text-white shadow-md border border-white/15 cursor-pointer transition-colors"
            title={
              currentLang === 'mr'
                ? 'मूळ दृश्य'
                : currentLang === 'hi'
                ? 'मूल दृश्य'
                : 'Reset Region View'
            }
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen map' : 'Fullscreen map'}
            className="hidden sm:inline-flex p-2 rounded-xl bg-[#10285D]/92 hover:bg-[#073997] text-white shadow-md border border-white/15 cursor-pointer transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>
      )}

      {/* Live Google Map */}
      {!useEmbedFallback ? (
        <APIProvider apiKey={apiKey} libraries={['marker']} language="en" region="IN">
          <GoogleMap
            mapId={mapId}
            defaultCenter={REGION_DEFAULT_CENTER}
            defaultZoom={REGION_DEFAULT_ZOOM}
            mapTypeId={mapMode}
            gestureHandling="cooperative"
            streetViewControl={false}
            fullscreenControl={false}
            mapTypeControl={false}
            cameraControl={false}
            rotateControl={false}
            zoomControl={true}
            internalUsageAttributionIds={[GOOGLE_MAPS_ATTRIBUTION_ID]}
            style={{ width: '100%', height: '100%' }}
          >
            <GoogleMapsCapabilityObserver
              onMapReadyChange={setIsMapReady}
              onAdvancedMarkersChange={setAdvancedMarkersAvailable}
              onConfigFailure={handleMapConfigFailure}
            />

            <MapCameraController
              activeDestination={activeDestination}
              resetCounter={resetCounter}
            />

            {canRenderAdvancedMarkers &&
              mappableDestinations.map((dest, idx) => {
                const isSelected = activeDestination?.id === dest.id;
                const pinStyle = getCategoryPinStyle(dest.category);
                if (typeof dest.lat !== 'number' || typeof dest.lng !== 'number') return null;

                return (
                  <AdvancedMarker
                    key={dest.id}
                    position={{ lat: dest.lat, lng: dest.lng }}
                    title={t(dest.name, currentLang)}
                    zIndex={isSelected ? 1000 : idx + 1}
                    onClick={() => handlePinClick(dest)}
                  >
                    <div className="relative flex flex-col items-center cursor-pointer select-none">
                      {/* Floating Active Title Callout (Active Pin ONLY) */}
                      {isSelected && (
                        <div className="mb-1.5 px-2.5 py-1 rounded-lg bg-[#10285D] text-white border border-[#FFEB00] shadow-xl whitespace-nowrap max-w-[220px] truncate text-[11px] font-black font-marathi">
                          {t(dest.name, currentLang)}
                        </div>
                      )}

                      {/* Custom Category Pin */}
                      <div
                        className={`rounded-full flex items-center justify-center border-2 transition-transform duration-300 ${
                          isSelected
                            ? 'w-10 h-10 scale-110 shadow-[0_0_0_5px_rgba(255,235,0,0.45),0_8px_20px_rgba(16,40,93,0.45)]'
                            : 'w-7 h-7 opacity-90 hover:opacity-100 hover:scale-110 shadow-md'
                        }`}
                        style={{
                          backgroundColor: isSelected ? '#FFEB00' : pinStyle.colorHex,
                          borderColor: isSelected ? '#10285D' : '#FFFFFF',
                          color: isSelected ? '#10285D' : '#FFFFFF'
                        }}
                      >
                        <CategoryIcon
                          category={dest.category}
                          className={isSelected ? 'w-4 h-4' : 'w-3.5 h-3.5'}
                        />
                      </div>

                      {/* Pointer Stem */}
                      <div
                        className="w-2 h-2 rotate-45 -mt-1 border-r border-b"
                        style={{
                          backgroundColor: isSelected ? '#FFEB00' : pinStyle.colorHex,
                          borderColor: isSelected ? '#10285D' : '#FFFFFF'
                        }}
                      />
                    </div>
                  </AdvancedMarker>
                );
              })}
          </GoogleMap>
        </APIProvider>
      ) : (
        <GoogleMapsEmbedFallback
          lat={
            activeDestination && typeof activeDestination.lat === 'number'
              ? activeDestination.lat
              : REGION_DEFAULT_CENTER.lat
          }
          lng={
            activeDestination && typeof activeDestination.lng === 'number'
              ? activeDestination.lng
              : REGION_DEFAULT_CENTER.lng
          }
          zoom={activeDestination ? 14 : REGION_DEFAULT_ZOOM}
          mapMode={mapMode}
          lang={currentLang}
          title={
            activeDestination
              ? t(activeDestination.name, currentLang)
              : 'Vasai–Virar, Maharashtra'
          }
          directionsUrl={
            activeDestination ? getDirectionsUrl(activeDestination, currentLang) : undefined
          }
        />
      )}

      {/* Map remains 100% unobstructed; selected location details appear in the bordered strip below */}
    </div>
  );

  // =========================================================================
  // SEARCH & CATEGORY FILTER STRIP
  // =========================================================================
  const renderSearchAndFilterControls = () => (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={
              currentLang === 'mr'
                ? 'वसई–विरार पर्यटन स्थळे शोधा'
                : currentLang === 'hi'
                ? 'वसई–विरार पर्यटन स्थल खोजें'
                : 'Search Vasai–Virar destinations'
            }
            placeholder={
              currentLang === 'mr'
                ? `सर्व ${VASAI_VIRAR_DESTINATIONS.length} स्थळांमध्ये शोधा (किल्ला, मंदिर, बीच, धबधबा...)`
                : currentLang === 'hi'
                ? `सभी ${VASAI_VIRAR_DESTINATIONS.length} स्थलों में खोजें (किला, मंदिर, समुद्र तट, झरना...)`
                : `Search ${VASAI_VIRAR_DESTINATIONS.length} destinations (forts, temples, beaches, waterfalls...)`
            }
            className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-[#10285D] placeholder:text-slate-400 focus:outline-none focus:border-[#073997] focus:ring-2 focus:ring-[#073997]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear destination search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono font-bold text-slate-500 px-3 py-2 rounded-xl bg-[#F5F7FC] border border-slate-200 tabular-nums">
            {filteredDestinations.length} / {VASAI_VIRAR_DESTINATIONS.length}{' '}
            {currentLang === 'mr' ? 'स्थळे' : currentLang === 'hi' ? 'स्थल' : 'Places'}
          </span>

          {mode === 'embedded' && onOpenFullPage && (
            <button
              type="button"
              onClick={onOpenFullPage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#073997] hover:bg-[#10285D] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#FFEB00]" />
              <span>
                {currentLang === 'mr'
                  ? 'पूर्ण पृष्ठ'
                  : currentLang === 'hi'
                  ? 'पूर्ण मानचित्र'
                  : 'Full Explorer'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
        {DESTINATION_CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat.id;
          const count =
            cat.id === 'all'
              ? VASAI_VIRAR_DESTINATIONS.length
              : VASAI_VIRAR_DESTINATIONS.filter(
                  (d) => d.category === cat.id || d.secondaryCategory === cat.id
                ).length;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveCategory(cat.id);
              }}
              aria-pressed={isSelected}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all inline-flex items-center gap-1.5 border ${
                isSelected
                  ? 'bg-[#073997] text-[#FFEB00] border-[#073997] shadow-xs'
                  : 'bg-white text-[#10285D] border-slate-200 hover:border-[#073997]'
              }`}
            >
              {cat.id !== 'all' && (
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: isSelected ? '#FFEB00' : cat.colorHex }}
                  aria-hidden="true"
                />
              )}
              <span>{t(cat.label, currentLang)}</span>
              <span
                className={`text-[10px] font-mono tabular-nums ${
                  isSelected ? 'text-white/90' : 'text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setActiveCategory('saved');
          }}
          aria-pressed={activeCategory === 'saved'}
          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all inline-flex items-center gap-1.5 border ${
            activeCategory === 'saved'
              ? 'bg-[#10285D] text-[#FFEB00] border-[#10285D]'
              : 'bg-white text-[#10285D] border-slate-200 hover:border-[#073997]'
          }`}
        >
          <Bookmark className="w-3 h-3" />
          <span>{currentLang === 'mr' ? 'जतन' : currentLang === 'hi' ? 'सहेजे' : 'Saved'}</span>
          <span className="text-[10px] font-mono tabular-nums opacity-80">{savedIds.length}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="w-full space-y-5 lg:space-y-6">
      {/* Shared Search & Category Filter Bar */}
      {renderSearchAndFilterControls()}

      {isDesktopViewport ? (
        /* ================================================================= */
        /* DESKTOP SPLIT-SCREEN (>= 1024px): 38% DIRECTORY + 62% STICKY MAP  */
        /* Zero Scroll Trapping — Natural Document Scroll Synchronizes Map   */
        /* ================================================================= */
        <div className="grid grid-cols-[38%_62%] gap-6 items-start">
          {/* Left: Editorial Destination Directory (38%) */}
          <div className="min-w-0 space-y-3" data-testid="discover-directory-list">
            {displayedDestinations.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-[#F7F9FD] p-8 text-center space-y-3">
                <Compass className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-[#10285D]">
                  {activeCategory === 'saved'
                    ? currentLang === 'mr'
                      ? 'अद्याप कोणतेही स्थळ जतन केलेले नाही.'
                      : currentLang === 'hi'
                      ? 'अभी तक कोई स्थल सहेजा नहीं गया है।'
                      : 'No saved places yet. Click the bookmark button on any destination.'
                    : currentLang === 'mr'
                    ? 'तुमच्या शोधाशी जुळणारे स्थळ सापडले नाही.'
                    : currentLang === 'hi'
                    ? 'आपकी खोज से मेल खाने वाला कोई स्थल नहीं मिला।'
                    : 'No destinations match your search or category filter.'}
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="px-4 py-2 rounded-xl bg-[#073997] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  {currentLang === 'mr'
                    ? 'फिल्टर साफ करा'
                    : currentLang === 'hi'
                    ? 'फ़िल्टर रीसेट करें'
                    : 'Reset Filters'}
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 px-1">
                  <span>
                    {currentLang === 'mr'
                      ? 'कार्ड स्क्रोल किंवा क्लिक करा — नकाशा आपोआप संवाद साधेल'
                      : currentLang === 'hi'
                      ? 'कार्ड स्क्रॉल या क्लिक करें — मानचित्र सहजता से संवाद करेगा'
                      : 'Scroll or click any card — Google Map glides smoothly'}
                  </span>
                  <span className="tabular-nums font-bold text-[#073997]">
                    {displayedDestinations.length} / {filteredDestinations.length}
                  </span>
                </div>

                {displayedDestinations.map((dest, idx) => renderDirectoryCard(dest, idx, true))}

                {mode === 'embedded' &&
                  !showAllEmbedded &&
                  filteredDestinations.length > displayedDestinations.length && (
                    <div className="pt-2 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowAllEmbedded(true)}
                        className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white hover:bg-[#F2F6FF] border border-[#073997]/40 text-[#073997] text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        <span>
                          {currentLang === 'mr'
                            ? `सर्व ${filteredDestinations.length} स्थळे येथेच पहा`
                            : currentLang === 'hi'
                            ? `सभी ${filteredDestinations.length} स्थल यहीं देखें`
                            : `Show All ${filteredDestinations.length} Places Here`}
                        </span>
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      {onOpenFullPage && (
                        <button
                          type="button"
                          onClick={onOpenFullPage}
                          className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#073997] hover:bg-[#10285D] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
                        >
                          <span>
                            {currentLang === 'mr'
                              ? 'पूर्ण नकाशा पृष्ठ'
                              : currentLang === 'hi'
                              ? 'पूर्ण पृष्ठ'
                              : 'Full Page'}
                          </span>
                          <ArrowRight className="w-4 h-4 text-[#FFEB00]" />
                        </button>
                      )}
                    </div>
                  )}

                {mode === 'embedded' &&
                  showAllEmbedded &&
                  activeCategory === 'all' &&
                  !searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setShowAllEmbedded(false)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#10285D] text-xs font-bold cursor-pointer transition-colors"
                    >
                      <ChevronUp className="w-4 h-4" />
                      <span>
                        {currentLang === 'mr'
                          ? 'प्रमुख १४ स्थळांपुरती यादी संक्षिप्त करा'
                          : currentLang === 'hi'
                          ? 'प्रमुख 14 स्थलों तक संक्षिप्त करें'
                          : 'Collapse to 14 Featured Highlights'}
                      </span>
                    </button>
                  )}
              </>
            )}
          </div>

          {/* Right: Sticky Interactive Google Map (62%) + Bordered Active Location Panel Below */}
          <div className="min-w-0 sticky top-[96px] flex flex-col gap-3">
            <div className="h-[calc(100vh-17rem)] min-h-[400px] max-h-[620px] w-full">
              {renderGoogleMapSurface(false)}
            </div>
            {activeDestination && renderBelowMapLocationBorder(activeDestination)}
          </div>
        </div>
      ) : (
        /* ================================================================= */
        /* MOBILE / TABLET (< 1024px): CLEAN SINGLE-MAP + ZERO-SCROLL-TRAP   */
        /* ================================================================= */
        <div className="space-y-3.5" data-testid="discover-mobile-explorer">
          {/* Segmented View Switcher: Map View vs Places List */}
          <div
            data-testid="discover-mobile-view-tabs"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#EEF2FA] border border-slate-200"
            role="tablist"
            aria-label="Mobile Map or List View"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileView === 'map'}
              onClick={() => setMobileView('map')}
              className={`min-h-[42px] rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mobileView === 'map'
                  ? 'bg-[#073997] text-[#FFEB00] shadow-xs'
                  : 'text-[#10285D] hover:bg-white/60'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" />
              <span>
                {currentLang === 'mr'
                  ? 'नकाशा दृश्य'
                  : currentLang === 'hi'
                  ? 'मानचित्र दृश्य'
                  : 'Map View'}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mobileView === 'list'}
              onClick={() => setMobileView('list')}
              className={`min-h-[42px] rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                mobileView === 'list'
                  ? 'bg-[#073997] text-[#FFEB00] shadow-xs'
                  : 'text-[#10285D] hover:bg-white/60'
              }`}
            >
              <List className="w-3.5 h-3.5 shrink-0" />
              <span>
                {currentLang === 'mr'
                  ? `स्थळांची यादी (${filteredDestinations.length})`
                  : currentLang === 'hi'
                  ? `स्थल सूची (${filteredDestinations.length})`
                  : `Places List (${filteredDestinations.length})`}
              </span>
            </button>
          </div>

          {/* Shared Sticky Map + Scroll-Synced Places Track: Map stays pinned while scrolling places, then releases cleanly to normal page scroll */}
          <div className="relative space-y-3" data-testid="discover-mobile-sticky-track">
            {mobileView === 'map' && (
              <div
                ref={(el) => {
                  mobileMapAnchorRef.current = el;
                  mobileStickyMapRef.current = el;
                }}
                data-testid="discover-mobile-sticky-map"
                className="sticky top-[62px] z-20 -mx-1 px-1 pt-1 pb-2 bg-[#FAF9F5]/95 backdrop-blur-md rounded-b-2xl shadow-[0_10px_24px_rgba(10,27,66,0.08)] space-y-2 scroll-mt-20"
              >
                {/* Compact 1-Row Map Toolbar */}
                <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#10285D] text-white shadow-xs">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-[#FFEB00] shrink-0" />
                    <span className="tabular-nums whitespace-nowrap">
                      {mappableDestinations.length}{' '}
                      {currentLang === 'mr' ? 'पिन' : currentLang === 'hi' ? 'पिन' : 'Pins'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div
                      className="inline-flex items-center rounded-lg bg-white/10 p-0.5 text-[10px] font-bold"
                      role="group"
                      aria-label="Map View Type"
                    >
                      {(
                        [
                          {
                            id: 'roadmap',
                            label:
                              currentLang === 'mr'
                                ? 'नकाशा'
                                : currentLang === 'hi'
                                ? 'मानचित्र'
                                : 'Map'
                          },
                          {
                            id: 'hybrid',
                            label:
                              currentLang === 'mr'
                                ? 'उपग्रह'
                                : currentLang === 'hi'
                                ? 'उपग्रह'
                                : 'Satellite'
                          },
                          {
                            id: 'terrain',
                            label:
                              currentLang === 'mr'
                                ? 'भूप्रदेश'
                                : currentLang === 'hi'
                                ? 'भूभाग'
                                : 'Terrain'
                          }
                        ] as const
                      ).map(({ id, label }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setMapMode(id)}
                          aria-pressed={mapMode === id}
                          className={`px-2 py-1 rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                            mapMode === id
                              ? 'bg-[#FFEB00] text-[#10285D]'
                              : 'text-blue-100 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleResetMap}
                      aria-label="Reset map region view"
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Pinned Interactive Google Map Canvas */}
                <div className="h-[235px] min-[400px]:h-[260px] sm:h-[300px] w-full">
                  {renderGoogleMapSurface(true)}
                </div>

                {/* Compact Active Pin Footer inside Sticky Dock (Shows currently scrolled pin + 1-tap Directions) */}
                {activeDestination && (
                  <div
                    data-testid="mobile-sticky-active-pin"
                    className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-white border border-[#073997]/25 shadow-2xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-[#10285D] font-marathi truncate">
                        {t(activeDestination.name, currentLang)}
                      </p>
                      <p className="text-[10.5px] text-slate-500 truncate">
                        {t(activeDestination.locality, currentLang)}
                      </p>
                    </div>
                    <a
                      href={getDirectionsUrl(activeDestination, currentLang)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#073997] text-white text-[11px] font-bold whitespace-nowrap shrink-0"
                    >
                      <Navigation className="w-3 h-3 text-[#FFEB00]" />
                      <span>
                        {currentLang === 'mr' ? 'मार्ग' : currentLang === 'hi' ? 'मार्ग' : 'Directions'}
                      </span>
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Scroll-Synced Destination Cards Directly Underneath Sticky Map */}
            <div className="space-y-2.5 pb-2" data-testid="discover-mobile-cards">
              <div className="flex items-center justify-between px-1 text-[11px] font-bold text-[#10285D]">
                <span>
                  {mobileView === 'map'
                    ? currentLang === 'mr'
                      ? 'खाली स्क्रोल करा — प्रत्येक स्थळ नकाशावर आपोआप पिन होईल'
                      : currentLang === 'hi'
                      ? 'नीचे स्क्रॉल करें — प्रत्येक स्थल मानचित्र पर स्वतः पिन होगा'
                      : 'Scroll places below — each destination pins live on map'
                    : currentLang === 'mr'
                    ? `सर्व जुळणारी स्थळे (${filteredDestinations.length})`
                    : currentLang === 'hi'
                    ? `सभी उपलब्ध स्थल (${filteredDestinations.length})`
                    : `All matching places (${filteredDestinations.length})`}
                </span>
                <span className="font-mono text-[10.5px] text-[#073997] tabular-nums shrink-0 ml-2">
                  {mobileVisibleDestinations.length} / {filteredDestinations.length}
                </span>
              </div>

            {filteredDestinations.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-[#F7F9FD] py-7 px-4 text-center space-y-2.5">
                <Compass className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-[#10285D]">
                  {activeCategory === 'saved'
                    ? currentLang === 'mr'
                      ? 'अद्याप कोणतेही स्थळ जतन केलेले नाही.'
                      : currentLang === 'hi'
                      ? 'अभी तक कोई स्थल सहेजा नहीं गया है।'
                      : 'No saved places yet.'
                    : currentLang === 'mr'
                    ? 'कोणतेही स्थळ सापडले नाही.'
                    : currentLang === 'hi'
                    ? 'कोई मिलता-जुलता स्थल नहीं मिला।'
                    : 'No matching places found.'}
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="px-4 py-2 rounded-xl bg-[#073997] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  {currentLang === 'mr'
                    ? 'फिल्टर साफ करा'
                    : currentLang === 'hi'
                    ? 'फ़िल्टर रीसेट करें'
                    : 'Clear Filters'}
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2.5">
                  {mobileVisibleDestinations.map((dest, idx) =>
                    renderMobileDestinationCard(dest, idx)
                  )}
                </div>

                {filteredDestinations.length > mobileVisibleDestinations.length && (
                  <div className="pt-1 flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => setMobileShowAll(true)}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F2F6FF] border border-[#073997]/40 text-[#073997] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                    >
                      <span>
                        {currentLang === 'mr'
                          ? `सर्व ${filteredDestinations.length} स्थळे दाखवा`
                          : currentLang === 'hi'
                          ? `सभी ${filteredDestinations.length} स्थल देखें`
                          : `Show All ${filteredDestinations.length} Places`}
                      </span>
                      <ChevronDown className="w-4 h-4" />
                    </button>

                    {mode === 'embedded' && onOpenFullPage && (
                      <button
                        type="button"
                        onClick={onOpenFullPage}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#073997] text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                      >
                        <span>
                          {currentLang === 'mr'
                            ? 'पूर्ण नकाशा पृष्ठ'
                            : currentLang === 'hi'
                            ? 'पूर्ण पृष्ठ'
                            : 'Full Explorer'}
                        </span>
                        <ArrowRight className="w-4 h-4 text-[#FFEB00]" />
                      </button>
                    )}
                  </div>
                )}

                {mobileShowAll && filteredDestinations.length > 10 && (
                  <button
                    type="button"
                    onClick={() => setMobileShowAll(false)}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#10285D] text-xs font-bold cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                    <span>
                      {currentLang === 'mr'
                        ? 'यादी संक्षिप्त करा'
                        : currentLang === 'hi'
                        ? 'सूची संक्षिप्त करें'
                        : 'Show Fewer Places'}
                    </span>
                  </button>
                )}
              </>
            )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
