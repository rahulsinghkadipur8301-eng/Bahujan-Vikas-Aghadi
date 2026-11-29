import React, { useEffect, useState } from 'react';
import { ArrowRight, BarChart3 } from 'lucide-react';
import { ConstituencyMap } from '../components/ConstituencyMap';
import { NagarsevakDirectory } from '../components/leadership/NagarsevakDirectory';
import { FindMyWardLookup } from '../components/FindMyWardLookup';
import { SectionHeader } from '../components/common/SectionHeader';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';
import {
  CautionNoteBox,
  EditorialAttributionLine,
  SourcesDrawer
} from '../components/common/SourceAttribution';
import { ElectionRecordItem, Lang, RouteId, t } from '../data/dossier/types';
import { ELECTION_CHART_SERIES, ELECTION_RECORDS } from '../data/dossier/visionAndElections';
import { computeSeatPercentage } from '../utils/dossierRules';

interface ElectionsViewProps {
  currentLang: Lang;
  initialSubTab?: string;
  onNavigate?: (route: RouteId, subTab?: string, sourceSectionId?: string) => void;
}

export const ElectionsView: React.FC<ElectionsViewProps> = ({
  currentLang,
  initialSubTab,
  onNavigate
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | ElectionRecordItem['type']>('all');

  const scrollToRoster = () => {
    const el = document.getElementById('nagarsevak-roster');
    if (!el) return;
    const offset = window.innerWidth < 640 ? 72 : 82;
    window.scrollTo({
      top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset),
      behavior: 'smooth'
    });
  };

  useEffect(() => {
    if (initialSubTab === 'nagarsevaks') {
      const timer = window.setTimeout(scrollToRoster, 140);
      return () => window.clearTimeout(timer);
    }
  }, [initialSubTab]);

  const filtered =
    typeFilter === 'all'
      ? ELECTION_RECORDS
      : ELECTION_RECORDS.filter((r) => r.type === typeFilter);

  const tabs: { id: 'all' | ElectionRecordItem['type']; label: { mr: string; en: string; hi: string } }[] = [
    { id: 'all', label: { mr: 'सर्व निवडणुका', en: 'All Records', hi: 'सभी अभिलेख' } },
    { id: 'municipal', label: { mr: 'महानगरपालिका (VVCMC)', en: 'Municipal (VVCMC)', hi: 'नगर निगम (VVCMC)' } },
    { id: 'assembly', label: { mr: 'विधानसभा', en: 'Assembly', hi: 'विधानसभा' } },
    { id: 'lok-sabha', label: { mr: 'लोकसभा संदर्भ', en: 'Lok Sabha Context', hi: 'लोकसभा संदर्भ' } },
    { id: 'registration', label: { mr: 'पक्षाची नोंदणी', en: 'ECI Registration', hi: 'ECI पंजीकरण' } }
  ];

  return (
    <div className="w-full bg-white/55">
      {/* Banner (Zero Blue Background — Light Canvas + Centered Animated Title) */}
      <section className="relative overflow-hidden bg-[#FAF9F5] text-[#0A1B42] bva-section border-b border-slate-200/80">
        <AmbientMotionBackdrop variant="warm" />
        <div className="bva-container relative z-10">
          <SectionHeader
            as="h1"
            eyebrow={
              currentLang === 'mr'
                ? 'निवडणुका व लोकशाही जनादेश · २००७–२०२६'
                : currentLang === 'hi'
                ? 'चुनाव एवं लोकतांत्रिक जनादेश · 2007–2026'
                : 'ELECTIONS & ELECTORAL RECORD · 2007–2026'
            }
            title={
              currentLang === 'mr'
                ? 'विधानसभा, महानगरपालिका आणि मतदारसंघ निकाल अभिलेख'
                : currentLang === 'hi'
                ? 'विधानसभा, नगर निगम एवं निर्वाचन क्षेत्र परिणाम अभिलेख'
                : 'Assembly, Municipal & Constituency Electoral Archive'
            }
            summary={
              currentLang === 'mr'
                ? '२०१५ व जानेवारी २०२६ मधील VVCMC महापालिका निकाल, २०१९ व २०२४ मधील महाराष्ट्र विधानसभा मतदारसंघ निकाल आणि निवडणूक आयोग नोंदणी—सर्व अभिलेख प्रमाणित स्रोतांसह येथे संकलित केले आहेत.'
                : currentLang === 'hi'
                ? '2015 एवं जनवरी 2026 के VVCMC नगर निगम परिणाम, 2019 व 2024 के महाराष्ट्र विधानसभा क्षेत्र परिणाम तथा निर्वाचन आयोग पंजीकरण—सभी अभिलेख प्रमाणित स्रोतों के साथ यहाँ संकलित हैं।'
                : 'Documents verified BVA electoral records across 2007–2026—including the 2015 and January 2026 VVCMC municipal elections (with SEC reconciliation notes) and the 2019 & 2024 Maharashtra Assembly constituency results.'
            }
            className="!pb-0"
          />
        </div>
      </section>

      {/* Seat Share Visualization (Clean SVG Bar Chart) */}
      <section className="bg-[#F5F7FC] bva-section border-b border-slate-200">
        <div className="bva-container">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#073997]" />
                <h2 className="text-xl font-black text-[#10285D] font-marathi">
                  {currentLang === 'mr'
                    ? 'प्रमुख निवडणूक निकाल तुलना (जागा व टक्केवारी)'
                    : currentLang === 'hi'
                    ? 'प्रमुख चुनावी परिणाम तुलना (2015–2026)'
                    : 'Electoral Seat-Share Overview (2015–2026)'}
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-500">
                Sources: CEO Maharashtra · State Election Commission · TOI · Hindustan Times
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {ELECTION_CHART_SERIES.map((bar) => {
                const pct = computeSeatPercentage(bar.bvaSeats, bar.totalSeats);
                const is2026Mandate = bar.bvaSeats === 71 && bar.totalSeats === 115;
                if (is2026Mandate) {
                  return (
                    <button
                      key={bar.year + bar.body}
                      type="button"
                      onClick={scrollToRoster}
                      className="text-left rounded-xl border-2 border-[#D4A000]/75 bg-[#FFFDF5] hover:bg-[#FEFCE8] hover:border-[#0A1B42] p-4 space-y-3 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between text-xs font-mono font-bold text-[#073997]">
                        <span>{t(bar.label, currentLang)}</span>
                        <span className="text-[#073997] tabular-nums">{pct}%</span>
                      </div>
                      <p className="text-3xl font-black text-[#10285D] tabular-nums">
                        {bar.bvaSeats}
                        <span className="text-base font-bold text-slate-500"> / {bar.totalSeats}</span>
                      </p>
                      <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#073997]"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                      <p className="text-xs text-slate-600 leading-snug">{t(bar.note, currentLang)}</p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#073997]">
                        <span>
                          {currentLang === 'mr'
                            ? '७० बविआ नगरसेवक पहा'
                            : currentLang === 'hi'
                            ? '70 बविआ नगरसेवक देखें'
                            : 'View 70 BVA Nagarsevaks'}
                        </span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </button>
                  );
                }
                return (
                  <div
                    key={bar.year + bar.body}
                    className="rounded-xl border border-slate-200 bg-[#F5F7FC] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-600">
                      <span>{t(bar.label, currentLang)}</span>
                      <span className="text-[#073997] tabular-nums">{pct}%</span>
                    </div>
                    <p className="text-3xl font-black text-[#10285D] tabular-nums">
                      {bar.bvaSeats}
                      <span className="text-base font-bold text-slate-500"> / {bar.totalSeats}</span>
                    </p>
                    <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          bar.bvaSeats === 0 ? 'bg-slate-400' : 'bg-[#073997]'
                        }`}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-600 leading-snug">{t(bar.note, currentLang)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Find My Ward & Nagarsevak Smart Geolocation Lookup */}
      <section className="bg-[#FAF9F5] bva-section border-b border-slate-200">
        <div className="bva-container">
          <FindMyWardLookup
            currentLang={currentLang}
            onNavigate={onNavigate}
            onJumpToFullRoster={scrollToRoster}
          />
        </div>
      </section>

      {/* 70 BVA Nagarsevaks Roster (Full Searchable & Ward-Filterable Directory) */}
      <section className="bg-white bva-section border-b border-slate-200">
        <div className="bva-container">
          <NagarsevakDirectory currentLang={currentLang} />
        </div>
      </section>

      {/* Historical Election Records Table/Cards */}
      <section className="bva-section border-b border-slate-200">
        <div className="bva-container space-y-6">
          <div className="flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer whitespace-nowrap transition-colors ${
                  typeFilter === tab.id
                    ? 'bg-[#073997] text-[#FFEB00]'
                    : 'bg-[#F5F7FC] text-[#10285D] hover:bg-slate-200'
                }`}
              >
                {t(tab.label, currentLang)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((rec) => (
              <article
                key={rec.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold text-[#073997] uppercase">
                      {rec.dateLabel}
                    </span>
                    <EditorialAttributionLine status={rec.contentStatus} lang={currentLang} />
                  </div>
                  <h3 className="text-xl font-black text-[#10285D] font-marathi leading-snug">
                    {t(rec.constituencyOrBody, currentLang)}
                  </h3>
                  {typeof rec.seatsWon === 'number' && typeof rec.totalSeats === 'number' && (
                    rec.seatsWon === 71 && rec.totalSeats === 115 ? (
                      <button
                        type="button"
                        onClick={scrollToRoster}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FEFCE8] hover:bg-[#FFF033] border border-[#D4A000]/70 text-sm font-mono font-black text-[#073997] tabular-nums cursor-pointer transition-colors"
                      >
                        <span>
                          Seats: {rec.seatsWon} / {rec.totalSeats} (
                          {computeSeatPercentage(rec.seatsWon, rec.totalSeats)}%)
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <p className="text-sm font-mono font-black text-[#073997] tabular-nums">
                        Seats: {rec.seatsWon} / {rec.totalSeats} (
                        {computeSeatPercentage(rec.seatsWon, rec.totalSeats)}%)
                      </p>
                    )
                  )}
                  <p className="text-sm text-slate-700 leading-relaxed">{t(rec.summary, currentLang)}</p>
                  <p className="text-xs text-slate-600 font-medium">{t(rec.candidatesNote, currentLang)}</p>

                  {rec.reconciliationNote && (
                    <CautionNoteBox
                      title={currentLang === 'mr' ? 'ताळमेळ नोंद' : 'Reconciliation Note'}
                      text={t(rec.reconciliationNote, currentLang)}
                    />
                  )}
                </div>

                <SourcesDrawer sourceIds={rec.sourceIds} lang={currentLang} />
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Preserved 132-Nalasopara & 133-Vasai Constituency Explorer */}
      <ConstituencyMap currentLang={currentLang} />
    </div>
  );
};
