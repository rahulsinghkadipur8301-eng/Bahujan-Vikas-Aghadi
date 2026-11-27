import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Search, Users, X } from 'lucide-react';
import { BVA_NAGARSEVAKS_2026 } from '../../data/dossier/nagarsevaks2026';
import { Lang } from '../../data/dossier/types';
import {
  computeNagarsevakScrollMetrics,
  countFullSweepWards,
  filterNagarsevaks,
  formatLocalizedSeatLabel,
  getDistinctNagarsevakWards,
  getLocalizedNagarsevakName
} from '../../utils/nagarsevakRules';

interface NagarsevakDataViewProps {
  currentLang: Lang;
  onOpenFullPage?: () => void;
}

/**
 * NagarsevakDataView:
 * - Card-only responsive, filterable grid for all 70 ward-wise BVA Nagarsevaks (1A–29C)
 * - Search bar filters live by Nagarsevak name, seat ID (e.g., 1A, 29C), ward number, or Sr. No.
 * - Calibrated scrollable viewport (with data-lenis-prevent + overscroll-contain + touch-pan-y)
 *   showing roughly half the roster initially while smoothly scrolling to reveal the remaining half
 */
export const NagarsevakDataView: React.FC<NagarsevakDataViewProps> = ({
  currentLang,
  onOpenFullPage
}) => {
  const [query, setQuery] = useState('');
  const [selectedWard, setSelectedWard] = useState<number | 'all'>('all');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [scrollState, setScrollState] = useState(() =>
    computeNagarsevakScrollMetrics(0, 1200, 600, BVA_NAGARSEVAKS_2026.length)
  );

  const wards = useMemo(() => getDistinctNagarsevakWards(BVA_NAGARSEVAKS_2026), []);
  const fullSweepWards = useMemo(() => countFullSweepWards(BVA_NAGARSEVAKS_2026), []);

  const filtered = useMemo(
    () => filterNagarsevaks(BVA_NAGARSEVAKS_2026, { query, ward: selectedWard }),
    [query, selectedWard]
  );

  const measureScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setScrollState(
      computeNagarsevakScrollMetrics(
        el.scrollTop,
        el.scrollHeight,
        el.clientHeight,
        filtered.length
      )
    );
  }, [filtered.length]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = 0;
    }
    const rafId = window.requestAnimationFrame(measureScroll);
    return () => window.cancelAnimationFrame(rafId);
  }, [filtered, measureScroll]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureScroll());
    ro.observe(el);
    return () => ro.disconnect();
  }, [measureScroll]);

  const handleQuickScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    if (scrollState.isAtBottom) {
      el.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      el.scrollBy({ top: Math.max(280, Math.round(el.clientHeight * 0.78)), behavior: 'smooth' });
    }
  };

  return (
    <div
      id="nagarsevak-roster"
      data-testid="nagarsevak-data-view"
      className="rounded-3xl bg-[#FAF9F5] border border-[#0A1B42]/16 overflow-hidden shadow-[0_12px_32px_rgba(10,27,66,0.06)]"
    >
      {/* Top Gold-Navy Accent Bar */}
      <div
        aria-hidden="true"
        className="h-[4px] w-full bg-gradient-to-r from-[#0A1B42] via-[#D4A000] to-[#0A1B42]"
      />

      <div className="p-4 sm:p-6 space-y-4">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[#E2E8F0]">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#073997] font-display">
              <Users className="w-3.5 h-3.5 text-[#D4A000]" />
              <span>
                {currentLang === 'mr'
                  ? `वसई–विरार महानगरपालिका · ${BVA_NAGARSEVAKS_2026.length} बविआ नगरसेवक यादी`
                  : currentLang === 'hi'
                  ? `वसई–विरार नगर निगम · ${BVA_NAGARSEVAKS_2026.length} बविआ नगरसेवक सूची`
                  : `VVCMC ELECTED ROSTER · ${BVA_NAGARSEVAKS_2026.length} BVA NAGARSEVAKS`}
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-[#0A1B42] font-marathi leading-snug">
              {currentLang === 'mr'
                ? 'बहुजन विकास आघाडी — प्रभागनिहाय ७० नगरसेवक'
                : currentLang === 'hi'
                ? 'बहुजन विकास आघाडी — प्रभागवार 70 नगरसेवक'
                : 'Bahujan Vikas Aaghadi — 70 Ward-Wise Nagarsevaks'}
            </h3>
          </div>

          {/* Summary KPI Badges */}
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
            <div className="rounded-xl bg-white border border-[#E2E8F0] px-3 py-1.5 text-center">
              <p className="text-sm sm:text-base font-black text-[#0A1B42] font-display tabular-nums leading-none">
                {BVA_NAGARSEVAKS_2026.length}
              </p>
              <p className="text-[10px] font-semibold text-[#526075] mt-0.5">
                {currentLang === 'mr' ? 'नगरसेवक' : currentLang === 'hi' ? 'नगरसेवक' : 'Nagarsevaks'}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2E8F0] px-3 py-1.5 text-center">
              <p className="text-sm sm:text-base font-black text-[#073997] font-display tabular-nums leading-none">
                {wards.length}
              </p>
              <p className="text-[10px] font-semibold text-[#526075] mt-0.5">
                {currentLang === 'mr' ? 'प्रभाग' : currentLang === 'hi' ? 'प्रभाग' : 'Wards'}
              </p>
            </div>
            <div className="rounded-xl bg-[#FEFCE8] border border-[#D4A000]/50 px-3 py-1.5 text-center">
              <p className="text-sm sm:text-base font-black text-[#0A1B42] font-display tabular-nums leading-none">
                {fullSweepWards}
              </p>
              <p className="text-[10px] font-semibold text-[#8C6A00] mt-0.5">
                {currentLang === 'mr' ? '४/४ पूर्ण प्रभाग' : currentLang === 'hi' ? '4/4 पूर्ण प्रभाग' : '4/4 Sweeps'}
              </p>
            </div>
          </div>
        </div>

        {/* Search Input + Live Count & Scroll Status */}
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              data-testid="nagarsevak-search-input"
              aria-label="Search Nagarsevak by name or seat ID"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                currentLang === 'mr'
                  ? 'नाव किंवा जागा (उदा. 1A, 29C) शोधा...'
                  : currentLang === 'hi'
                  ? 'नाम या सीट (जैसे 1A, 29C) खोजें...'
                  : 'Search by name or seat ID (e.g. 1A, 29C)...'
              }
              className="w-full pl-10 pr-9 py-2.5 min-h-[44px] rounded-xl bg-white border border-[#CBD5E1] focus:border-[#073997] focus:outline-none text-xs sm:text-sm text-[#0A1B42] placeholder:text-[#64748B]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear Nagarsevak search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[#64748B] hover:text-[#0A1B42] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <span
              data-testid="nagarsevak-result-count"
              className="text-xs font-bold text-[#0A1B42] tabular-nums"
            >
              {currentLang === 'mr'
                ? `${filtered.length} / ${BVA_NAGARSEVAKS_2026.length} नगरसेवक`
                : currentLang === 'hi'
                ? `${filtered.length} / ${BVA_NAGARSEVAKS_2026.length} नगरसेवक`
                : `${filtered.length} of ${BVA_NAGARSEVAKS_2026.length} Nagarsevaks`}
            </span>

            {scrollState.canScroll && (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#526075] bg-white border border-[#E2E8F0] rounded-lg px-2.5 py-1">
                <span className="w-12 h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                  <span
                    className="block h-full rounded-full bg-[#073997] transition-[width] duration-150"
                    style={{ width: `${Math.max(12, scrollState.progressPct)}%` }}
                  />
                </span>
                <span className="font-mono tabular-nums text-[10px] text-[#073997] font-bold">
                  {scrollState.progressPct}%
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Ward Filter Strip (Touch-Scrollable on Mobile, Wrapped on Desktop) */}
        <div
          role="group"
          aria-label="Filter Nagarsevaks by Ward"
          data-lenis-prevent
          data-lenis-prevent-wheel
          data-lenis-prevent-touch
          className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:flex-wrap"
        >
          <button
            type="button"
            data-testid="nagarsevak-ward-all"
            onClick={() => setSelectedWard('all')}
            aria-pressed={selectedWard === 'all'}
            className={`px-3 py-1.5 min-h-[36px] rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
              selectedWard === 'all'
                ? 'bg-[#FFF033] text-[#0A1B42] border-[#0A1B42]'
                : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#0A1B42]/40'
            }`}
          >
            {currentLang === 'mr' ? 'सर्व प्रभाग (७०)' : currentLang === 'hi' ? 'सभी प्रभाग (70)' : 'All Wards (70)'}
          </button>
          {wards.map((ward) => (
            <button
              key={ward}
              type="button"
              data-testid={`nagarsevak-ward-${ward}`}
              onClick={() => setSelectedWard(ward)}
              aria-pressed={selectedWard === ward}
              className={`px-2.5 py-1.5 min-h-[36px] rounded-lg text-[11px] font-bold font-mono whitespace-nowrap shrink-0 cursor-pointer transition-colors border tabular-nums ${
                selectedWard === ward
                  ? 'bg-[#0A1B42] text-[#FFF033] border-[#0A1B42]'
                  : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#0A1B42]/45'
              }`}
            >
              {currentLang === 'mr' || currentLang === 'hi' ? `प्रभाग ${ward}` : `W-${ward}`}
            </button>
          ))}
        </div>

        {/* Empty Search State OR Scrollable Card-Only Grid (Half Visible Initially, Remaining Half Smoothly Scrollable) */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E2E8F0] p-8 text-center space-y-2.5">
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
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#FFF033] text-[#0A1B42] border border-[#0A1B42]/20 text-xs font-extrabold cursor-pointer"
            >
              {currentLang === 'mr' ? 'फिल्टर रीसेट करा' : 'Reset search & ward filter'}
            </button>
          </div>
        ) : (
          <div className="relative rounded-2xl bg-white/75 border border-[#E2E8F0] p-2.5 sm:p-3.5">
            {/* Independent Scrollable Viewport — data-lenis-prevent ensures desktop mousewheel & mobile touch scroll cleanly inside! */}
            <div
              ref={scrollRef}
              data-testid="nagarsevak-scroll-viewport"
              data-lenis-prevent
              data-lenis-prevent-wheel
              data-lenis-prevent-touch
              tabIndex={0}
              role="region"
              aria-label="Scrollable list of 70 BVA Nagarsevaks"
              onScroll={measureScroll}
              className="nagarsevak-scroll-area max-h-[460px] sm:max-h-[540px] lg:max-h-[600px] overflow-y-auto overscroll-contain touch-pan-y pr-1.5 sm:pr-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#073997]/40 rounded-xl"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 pb-2">
                {filtered.map((rec) => (
                  <article
                    key={rec.seat}
                    data-testid={`nagarsevak-card-${rec.seat}`}
                    className="rounded-xl bg-white border border-[#E2E8F0] hover:border-[#0A1B42]/50 hover:shadow-xs px-3 py-2.5 flex items-center gap-3 transition-all"
                  >
                    <div className="w-11 h-11 rounded-lg bg-[#FEFCE8] border border-[#D4A000]/65 flex flex-col items-center justify-center shrink-0">
                      <span className="text-xs font-black font-mono text-[#0A1B42] leading-none">
                        {rec.seat}
                      </span>
                      <span className="text-[9px] font-mono font-bold text-[#8C6A00] leading-none mt-1">
                        #{rec.srNo}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[13px] font-extrabold text-[#0A1B42] leading-snug break-words ${
                          currentLang === 'en' ? 'font-sans' : 'font-marathi'
                        }`}
                      >
                        {getLocalizedNagarsevakName(rec, currentLang)}
                      </p>
                      <p className="text-[10px] font-semibold text-[#526075] mt-0.5">
                        {formatLocalizedSeatLabel(rec, currentLang)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Subtle Bottom Fade Cue when More Cards Remain Below */}
            {scrollState.canScroll && !scrollState.isAtBottom && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 bottom-3 h-12 rounded-b-xl bg-gradient-to-t from-white via-white/80 to-transparent"
              />
            )}
          </div>
        )}

        {/* Scroll Control & Full Page Footer Row */}
        <div className="pt-0.5 flex flex-wrap items-center justify-between gap-2.5">
          {scrollState.canScroll ? (
            <button
              type="button"
              data-testid="nagarsevak-scroll-btn"
              onClick={handleQuickScroll}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] border border-[#0A1B42]/25 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
            >
              {scrollState.isAtBottom ? (
                <>
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>
                    {currentLang === 'mr'
                      ? 'यादीच्या सुरुवातीला जा'
                      : currentLang === 'hi'
                      ? 'सूची के शीर्ष पर जाएँ'
                      : 'Scroll to Top of Roster'}
                  </span>
                </>
              ) : (
                <>
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>
                    {currentLang === 'mr'
                      ? `पुढील नगरसेवक पाहण्यासाठी स्क्रोल करा (${scrollState.progressPct}%)`
                      : currentLang === 'hi'
                      ? `शेष नगरसेवक देखने के लिए स्क्रॉल करें (${scrollState.progressPct}%)`
                      : `Scroll to View Remaining Cards (${scrollState.progressPct}%)`}
                  </span>
                </>
              )}
            </button>
          ) : (
            <span className="text-[11px] font-medium text-[#526075]">
              {currentLang === 'mr'
                ? 'सर्व जुळणारे नगरसेवक दाखवले आहेत'
                : currentLang === 'hi'
                ? 'सभी मिलते-जुलते नगरसेवक प्रदर्शित हैं'
                : 'All matching Nagarsevaks displayed'}
            </span>
          )}

          {onOpenFullPage && (
            <button
              type="button"
              onClick={onOpenFullPage}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[42px] rounded-xl bg-white hover:bg-[#FEFCE8] text-[#073997] border border-[#0A1B42]/20 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors ml-auto"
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
      </div>
    </div>
  );
};
