import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ChevronDown, ChevronUp, MapPin, Search, Users, X } from 'lucide-react';
import { BVA_NAGARSEVAKS_2026 } from '../../data/dossier/nagarsevaks2026';
import { Lang } from '../../data/dossier/types';
import {
  countFullSweepWards,
  filterNagarsevaks,
  formatLocalizedSeatLabel,
  getDistinctNagarsevakWards,
  getLocalizedNagarsevakName
} from '../../utils/nagarsevakRules';

gsap.registerPlugin(ScrollTrigger);

interface NagarsevakDirectoryProps {
  currentLang: Lang;
  /** Compact homepage preview shows top 12 cards by default with instant "Show All 70" expansion & full search across all 70 */
  compact?: boolean;
  onOpenFullPage?: () => void;
}

export const NagarsevakDirectory: React.FC<NagarsevakDirectoryProps> = ({
  currentLang,
  compact = false,
  onOpenFullPage
}) => {
  const [query, setQuery] = useState('');
  const [selectedWard, setSelectedWard] = useState<number | 'all'>('all');
  const [expanded, setExpanded] = useState(!compact);
  const [activeScrollWard, setActiveScrollWard] = useState<number | null>(null);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const wardStripRef = useRef<HTMLDivElement | null>(null);

  const wards = useMemo(() => getDistinctNagarsevakWards(BVA_NAGARSEVAKS_2026), []);
  const fullSweepWards = useMemo(() => countFullSweepWards(BVA_NAGARSEVAKS_2026), []);

  const filtered = useMemo(
    () => filterNagarsevaks(BVA_NAGARSEVAKS_2026, { query, ward: selectedWard }),
    [query, selectedWard]
  );

  const isFiltering = query.trim().length > 0 || selectedWard !== 'all';
  const showAllCards = expanded || isFiltering;
  const visibleRecords = showAllCards ? filtered : filtered.slice(0, 12);

  // Keep global GSAP ScrollTrigger positions synced whenever card list height changes
  useEffect(() => {
    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 80);
    return () => window.clearTimeout(timer);
  }, [expanded, selectedWard, query, visibleRecords.length]);

  // Smooth scroll-sync: tracks which ward's cards are currently aligned with the viewport reading line
  useEffect(() => {
    if (selectedWard !== 'all' || query.trim().length > 0 || visibleRecords.length === 0) {
      setActiveScrollWard(selectedWard === 'all' ? null : selectedWard);
      return;
    }

    let rafId: number | null = null;
    const syncVisibleWard = () => {
      rafId = null;
      const rootEl = rootRef.current;
      if (!rootEl) return;
      const rootRect = rootEl.getBoundingClientRect();
      // Only highlight scroll-synced ward while roster is actually in the viewport
      if (rootRect.bottom < 120 || rootRect.top > window.innerHeight - 100) {
        setActiveScrollWard(null);
        return;
      }

      const cards = rootEl.querySelectorAll<HTMLElement>('[data-nagarsevak-ward]');
      const readingLine = window.innerWidth < 640 ? 185 : 220;
      let bestWard: number | null = null;
      let bestDist = Number.POSITIVE_INFINITY;

      for (let i = 0; i < cards.length; i++) {
        const rect = cards[i].getBoundingClientRect();
        if (rect.bottom < 80 || rect.top > window.innerHeight) continue;
        const dist = Math.abs(rect.top - readingLine);
        if (dist < bestDist) {
          bestDist = dist;
          bestWard = Number(cards[i].getAttribute('data-nagarsevak-ward'));
        }
      }

      if (bestWard !== null) {
        setActiveScrollWard((prev) => (prev === bestWard ? prev : bestWard));
      }
    };

    const scheduleSync = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(syncVisibleWard);
    };

    syncVisibleWard();
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    return () => {
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [selectedWard, query, visibleRecords.length]);

  // Gently keep the scroll-synced ward pill visible inside the horizontal strip on mobile
  useEffect(() => {
    if (!activeScrollWard || !wardStripRef.current) return;
    const strip = wardStripRef.current;
    const activeChip = strip.querySelector<HTMLElement>(
      `[data-testid="nagarsevak-ward-${activeScrollWard}"]`
    );
    if (!activeChip) return;
    const targetLeft =
      activeChip.offsetLeft - strip.clientWidth / 2 + activeChip.clientWidth / 2;
    strip.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
  }, [activeScrollWard]);

  const handleToggleExpand = () => {
    setExpanded((prev) => {
      const next = !prev;
      if (!next && rootRef.current) {
        const top = Math.max(
          0,
          rootRef.current.getBoundingClientRect().top + window.scrollY - 92
        );
        window.scrollTo({ top, behavior: 'smooth' });
      }
      return next;
    });
  };

  return (
    <div
      ref={rootRef}
      id="nagarsevak-roster"
      data-testid="nagarsevak-directory"
      data-lang={currentLang}
      className="scroll-mt-24 sm:scroll-mt-28 rounded-3xl bg-[#FAF9F5] border border-[#0A1B42]/16 shadow-[0_12px_32px_rgba(10,27,66,0.06)]"
    >
      {/* Top Gold-Navy Accent Bar */}
      <div
        aria-hidden="true"
        className="h-[4px] w-full rounded-t-3xl bg-gradient-to-r from-[#0A1B42] via-[#D4A000] to-[#0A1B42]"
      />

      <div className="p-4 sm:p-6 space-y-4">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-3.5 border-b border-[#E2E8F0]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#073997] font-display">
              <Users className="w-3.5 h-3.5 text-[#D4A000] shrink-0" />
              <span>
                {currentLang === 'mr'
                  ? `वसई–विरार महानगरपालिका · ${BVA_NAGARSEVAKS_2026.length} बविआ नगरसेवक यादी`
                  : currentLang === 'hi'
                  ? `वसई–विरार नगर निगम · ${BVA_NAGARSEVAKS_2026.length} बविआ नगरसेवक सूची`
                  : `VVCMC ELECTED ROSTER · ${BVA_NAGARSEVAKS_2026.length} BVA NAGARSEVAKS`}
              </span>
            </div>
            <h3 className="text-lg sm:text-2xl font-black text-[#0A1B42] font-marathi leading-snug">
              {currentLang === 'mr'
                ? 'बहुजन विकास आघाडी — प्रभागनिहाय ७० नगरसेवक'
                : currentLang === 'hi'
                ? 'बहुजन विकास आघाडी — प्रभागवार 70 नगरसेवक'
                : 'Bahujan Vikas Aaghadi — 70 Ward-Wise Nagarsevaks'}
            </h3>
          </div>

          {/* Summary KPI Badges */}
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
            <div className="rounded-xl bg-white border border-[#E2E8F0] px-2.5 sm:px-3 py-1.5 text-center">
              <p className="text-sm sm:text-base font-black text-[#0A1B42] font-display tabular-nums leading-none">
                {BVA_NAGARSEVAKS_2026.length}
              </p>
              <p className="text-[10px] font-semibold text-[#526075] mt-0.5 leading-tight">
                {currentLang === 'mr' ? 'नगरसेवक' : currentLang === 'hi' ? 'नगरसेवक' : 'Nagarsevaks'}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2E8F0] px-2.5 sm:px-3 py-1.5 text-center">
              <p className="text-sm sm:text-base font-black text-[#073997] font-display tabular-nums leading-none">
                {wards.length}
              </p>
              <p className="text-[10px] font-semibold text-[#526075] mt-0.5 leading-tight">
                {currentLang === 'mr' ? 'प्रभाग' : currentLang === 'hi' ? 'प्रभाग' : 'Wards'}
              </p>
            </div>
            <div className="rounded-xl bg-[#FEFCE8] border border-[#D4A000]/50 px-2.5 sm:px-3 py-1.5 text-center">
              <p className="text-sm sm:text-base font-black text-[#0A1B42] font-display tabular-nums leading-none">
                {fullSweepWards}
              </p>
              <p className="text-[10px] font-semibold text-[#8C6A00] mt-0.5 leading-tight">
                {currentLang === 'mr' ? '४/४ प्रभाग' : currentLang === 'hi' ? '4/4 प्रभाग' : '4/4 Sweeps'}
              </p>
            </div>
          </div>
        </div>

        {/* Sticky Scroll-Synced Search & Ward Filter Bar */}
        <div
          data-testid="nagarsevak-sticky-controls"
          className="sticky top-[56px] sm:top-[72px] z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2.5 bg-[#FAF9F5]/96 backdrop-blur-md border-b border-[#E2E8F0]/80 space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                data-testid="nagarsevak-search-input"
                aria-label={
                  currentLang === 'mr'
                    ? 'नगरसेवक नाव, जागा किंवा प्रभाग क्रमांक शोधा'
                    : currentLang === 'hi'
                    ? 'नगरसेवक नाम, सीट या प्रभाग संख्या खोजें'
                    : 'Search Nagarsevak by name, seat, or ward number'
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  currentLang === 'mr'
                    ? 'नाव, जागा (1D, 29C) किंवा प्रभाग शोधा...'
                    : currentLang === 'hi'
                    ? 'नाम, सीट (1D, 29C) या प्रभाग खोजें...'
                    : 'Search name, seat (1D, 29C), or ward...'
                }
                className="w-full pl-10 pr-10 py-2.5 min-h-[46px] rounded-xl bg-white border border-[#CBD5E1] focus:border-[#073997] focus:outline-none text-base sm:text-sm text-[#0A1B42] placeholder:text-[#64748B]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={
                    currentLang === 'mr'
                      ? 'शोध पुसा'
                      : currentLang === 'hi'
                      ? 'खोज साफ़ करें'
                      : 'Clear search'
                  }
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#64748B] hover:text-[#0A1B42] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2">
              {activeScrollWard !== null && selectedWard === 'all' && !query && (
                <span
                  data-testid="nagarsevak-active-scroll-ward"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FEFCE8] border border-[#D4A000]/60 text-xs font-extrabold text-[#0A1B42] tabular-nums"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#B58900]" />
                  <span>
                    {currentLang === 'mr'
                      ? `प्रभाग ${activeScrollWard}`
                      : currentLang === 'hi'
                      ? `प्रभाग ${activeScrollWard}`
                      : `Ward ${activeScrollWard}`}
                  </span>
                </span>
              )}
              <span
                data-testid="nagarsevak-result-count"
                className="text-xs font-bold text-[#526075] tabular-nums"
              >
                {currentLang === 'mr'
                  ? `${visibleRecords.length} / ${filtered.length} नगरसेवक`
                  : currentLang === 'hi'
                  ? `${visibleRecords.length} / ${filtered.length} नगरसेवक`
                  : `Showing ${visibleRecords.length} of ${filtered.length}`}
              </span>
            </div>
          </div>

          {/* Scroll-Synced Ward Filter Strip (Smooth Horizontal Swipe on Mobile, Clean Wrap on Desktop) */}
          <div
            ref={wardStripRef}
            role="group"
            aria-label={
              currentLang === 'mr'
                ? 'प्रभागानुसार नगरसेवक निवडा'
                : currentLang === 'hi'
                ? 'प्रभाग के अनुसार नगरसेवक चुनें'
                : 'Filter Nagarsevaks by Ward'
            }
            className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar sm:flex-wrap"
          >
            <button
              type="button"
              data-testid="nagarsevak-ward-all"
              onClick={() => setSelectedWard('all')}
              aria-pressed={selectedWard === 'all'}
              className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                selectedWard === 'all'
                  ? 'bg-[#FFF033] text-[#0A1B42] border-[#0A1B42]'
                  : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#0A1B42]/40'
              }`}
            >
              {currentLang === 'mr'
                ? 'सर्व प्रभाग (७०)'
                : currentLang === 'hi'
                ? 'सभी प्रभाग (70)'
                : 'All Wards (70)'}
            </button>
            {wards.map((ward) => {
              const isSelected = selectedWard === ward;
              const isScrollSynced =
                selectedWard === 'all' && activeScrollWard === ward && !query;
              return (
                <button
                  key={ward}
                  type="button"
                  data-testid={`nagarsevak-ward-${ward}`}
                  data-scroll-active={isScrollSynced ? 'true' : 'false'}
                  onClick={() => setSelectedWard(ward)}
                  aria-pressed={isSelected}
                  className={`px-3 py-2 min-h-[40px] rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 border tabular-nums ${
                    isSelected
                      ? 'bg-[#0A1B42] text-[#FFF033] border-[#0A1B42]'
                      : isScrollSynced
                      ? 'bg-[#FEFCE8] text-[#0A1B42] border-[#D4A000] ring-1 ring-[#D4A000]/50'
                      : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#0A1B42]/45'
                  }`}
                >
                  {currentLang === 'mr'
                    ? `प्रभाग ${ward}`
                    : currentLang === 'hi'
                    ? `प्रभाग ${ward}`
                    : `W-${ward}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Empty Search State */}
        {visibleRecords.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 text-center space-y-2">
            <p className="text-sm font-bold text-[#0A1B42]">
              {currentLang === 'mr'
                ? 'जुळणारे नगरसेवक नाव सापडले नाही.'
                : currentLang === 'hi'
                ? 'कोई मिलता-जुलता नगरसेवक नहीं मिला।'
                : 'No matching Nagarsevak found.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedWard('all');
              }}
              className="px-4 py-2 min-h-[40px] rounded-lg bg-[#FEFCE8] border border-[#D4A000]/50 text-xs font-extrabold text-[#0A1B42] hover:bg-[#FFF033] cursor-pointer transition-colors"
            >
              {currentLang === 'mr'
                ? 'फिल्टर रीसेट करा'
                : currentLang === 'hi'
                ? 'फ़िल्टर रीसेट करें'
                : 'Reset search & ward filter'}
            </button>
          </div>
        ) : (
          /* Cards-Only Responsive Grid (Mobile-First, Zero Table, Zero Nested Scroll Trap) */
          <div
            data-testid="nagarsevak-cards-grid"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3"
          >
            {visibleRecords.map((rec) => {
              const displayName = getLocalizedNagarsevakName(rec, currentLang);
              const seatMeta = formatLocalizedSeatLabel(rec, currentLang);
              return (
                <article
                  key={rec.seat}
                  data-testid={`nagarsevak-card-${rec.seat}`}
                  data-nagarsevak-ward={rec.wardNumber}
                  className="group rounded-2xl bg-white border border-[#E2E8F0] hover:border-[#0A1B42]/45 hover:shadow-[0_6px_18px_rgba(10,27,66,0.07)] px-3.5 py-3 flex items-center gap-3 transition-all"
                >
                  <div className="w-12 h-11 rounded-xl bg-[#FEFCE8] group-hover:bg-[#FFF033] border border-[#D4A000]/60 flex flex-col items-center justify-center shrink-0 transition-colors">
                    <span className="text-xs font-black font-mono text-[#0A1B42] leading-none tabular-nums">
                      {rec.seat}
                    </span>
                    <span className="text-[9px] font-mono font-bold text-[#8C6A00] leading-none mt-1 tabular-nums">
                      #{rec.srNo}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[13.5px] sm:text-[14px] font-extrabold text-[#0A1B42] leading-snug break-words ${
                        currentLang === 'en' ? 'font-sans' : 'font-marathi'
                      }`}
                    >
                      {displayName}
                    </p>
                    <p className="text-[11px] font-semibold text-[#526075] mt-0.5 leading-tight">
                      {seatMeta}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Footer Expand / Full Page Controls */}
        {(compact && !isFiltering && filtered.length > 12) || onOpenFullPage ? (
          <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            {compact && !isFiltering && filtered.length > 12 && (
              <button
                type="button"
                data-testid="nagarsevak-toggle-all"
                onClick={handleToggleExpand}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] border border-[#0A1B42]/25 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
              >
                {expanded ? (
                  <>
                    <ChevronUp className="w-4 h-4" />
                    <span>
                      {currentLang === 'mr'
                        ? 'संक्षिप्त यादी दाखवा'
                        : currentLang === 'hi'
                        ? 'संक्षिप्त सूची देखें'
                        : 'Show Compact List'}
                    </span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4" />
                    <span>
                      {currentLang === 'mr'
                        ? `सर्व ${filtered.length} नगरसेवक पहा`
                        : currentLang === 'hi'
                        ? `सभी ${filtered.length} नगरसेवक देखें`
                        : `Show All ${filtered.length} Nagarsevaks`}
                    </span>
                  </>
                )}
              </button>
            )}

            {onOpenFullPage && (
              <button
                type="button"
                onClick={onOpenFullPage}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-[#FEFCE8] text-[#073997] border border-[#0A1B42]/20 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors sm:ml-auto"
              >
                <span>
                  {currentLang === 'mr'
                    ? 'पूर्ण निवडणूक पृष्ठ उघडा'
                    : currentLang === 'hi'
                    ? 'संपूर्ण चुनाव पृष्ठ खोलें'
                    : 'Open Full Elections Roster'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
