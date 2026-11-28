import React, { useMemo, useState } from 'react';
import { Filter, Landmark } from 'lucide-react';
import { SectionHeader } from '../components/common/SectionHeader';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';
import {
  CautionNoteBox,
  ProjectStatusTag,
  SourcesDrawer
} from '../components/common/SourceAttribution';
import { Lang, ProjectStatus, t } from '../data/dossier/types';
import { FUTURE_PROPOSALS, VVCMC_BUDGET_2026_27 } from '../data/dossier/visionAndElections';
import { filterFutureProposals } from '../utils/dossierRules';

interface VisionViewProps {
  currentLang: Lang;
}

export const VisionView: React.FC<VisionViewProps> = ({ currentLang }) => {
  const [pillarFilter, setPillarFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');

  const filtered = useMemo(
    () =>
      filterFutureProposals(FUTURE_PROPOSALS, {
        pillar: pillarFilter,
        status: statusFilter
      }),
    [pillarFilter, statusFilter]
  );

  const pillars = [
    { id: 'all', label: { mr: 'सर्व ९ स्तंभ', en: 'All 9 Pillars', hi: 'सभी 9 स्तंभ' } },
    { id: 'water', label: { mr: 'पाणी सुरक्षा', en: 'Water', hi: 'जल' } },
    { id: 'roads', label: { mr: 'रस्ते', en: 'Roads', hi: 'सड़क' } },
    { id: 'healthcare', label: { mr: 'आरोग्य', en: 'Healthcare', hi: 'स्वास्थ्य' } },
    { id: 'drainage', label: { mr: 'पाणी निचरा', en: 'Drainage', hi: 'जल निकासी' } },
    { id: 'sports', label: { mr: 'क्रीडा', en: 'Sports', hi: 'खेल' } },
    { id: 'environment', label: { mr: 'पर्यावरण', en: 'Environment', hi: 'पर्यावरण' } },
    { id: 'education', label: { mr: 'शिक्षण', en: 'Education', hi: 'शिक्षा' } },
    { id: 'urban', label: { mr: 'शहरी नियोजन', en: 'Urban Growth', hi: 'शहरी विकास' } },
    { id: 'transport', label: { mr: 'वाहतूक', en: 'Transport', hi: 'परिवहन' } }
  ];

  const statuses: { id: ProjectStatus | 'all'; label: string }[] = [
    { id: 'all', label: 'All Statuses' },
    { id: 'under-construction', label: 'UNDER CONSTRUCTION' },
    { id: 'announced', label: 'ANNOUNCED' },
    { id: 'proposed', label: 'PROPOSED' },
    { id: 'unknown', label: 'NEEDS VERIFICATION' }
  ];

  const constructionSharePct = Math.round(
    (VVCMC_BUDGET_2026_27.constructionAllocationCrore / VVCMC_BUDGET_2026_27.totalBudgetCrore) * 100
  );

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
                ? 'भविष्यदृष्टी · नियोजित वसई–विरार प्रकल्प'
                : 'OUR VISION · FUTURE VASAI–VIRAR PRIORITIES'
            }
            title={
              currentLang === 'mr'
                ? '२०२६–२७ नागरी अर्थसंकल्प व शाश्वत विकास आराखडा'
                : '2026–27 Civic Budget Context & Nine Sustainable Priorities'
            }
            summary={
              currentLang === 'mr'
                ? 'या विभागात प्रस्तावित, घोषित आणि प्रगतीपथावरील प्रादेशिक व महापालिका प्रकल्प स्पष्ट स्थिती-लेबलसह मांडले आहेत. कोणताही प्रस्तावित प्रकल्प पूर्ण झाल्याचा दावा येथे केलेला नाही.'
                : 'Every future proposal carries an explicit statutory status tag (ANNOUNCED, PROPOSED, UNDER CONSTRUCTION, or NEEDS VERIFICATION). Proposed municipal and MMRDA works are never misrepresented as completed.'
            }
            className="!pb-0"
          />
        </div>
      </section>

      {/* VVCMC 2026-27 Budget Context Strip */}
      <section className="bg-[#F5F7FC] bva-section border-b border-slate-200">
        <div className="bva-container">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#073997] uppercase">
                  <Landmark className="w-4 h-4 text-[#B59238]" />
                  <span>VVCMC Budget {VVCMC_BUDGET_2026_27.financialYear} ({VVCMC_BUDGET_2026_27.reportedDate})</span>
                </div>
                <p className="text-4xl font-black text-[#073997] tabular-nums">
                  {t(VVCMC_BUDGET_2026_27.totalLabel, currentLang)}
                </p>
                <p className="text-sm font-bold text-slate-800">
                  {t(VVCMC_BUDGET_2026_27.constructionLabel, currentLang)}
                </p>
              </div>

              <div className="lg:col-span-7 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-700">
                  <span>Construction & Infrastructure Share</span>
                  <span className="tabular-nums">{constructionSharePct}% of Total Budget</span>
                </div>
                <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                  <div
                    className="h-full bg-gradient-to-r from-[#073997] to-[#D7B45B]"
                    style={{ width: `${constructionSharePct}%` }}
                  />
                </div>
                <CautionNoteBox text={t(VVCMC_BUDGET_2026_27.sourceNote, currentLang)} />
              </div>
            </div>
            <SourcesDrawer sourceIds={VVCMC_BUDGET_2026_27.sourceIds} lang={currentLang} />
          </div>
        </div>
      </section>

      {/* Filterable 9-Pillar Future Matrix */}
      <section className="bva-section">
        <div className="bva-container space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
            <div className="flex flex-wrap gap-1.5">
              {pillars.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPillarFilter(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    pillarFilter === p.id
                      ? 'bg-[#073997] text-[#FFEB00]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t(p.label, currentLang)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Filter className="w-4 h-4 text-slate-500" />
              <select
                aria-label="Filter by project status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ProjectStatus | 'all')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                {statuses.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center rounded-2xl border border-slate-200 bg-[#F5F7FC] text-sm text-slate-600">
              No proposals match this pillar and status combination. Reset filters to view all 9 pillars.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className="group rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between hover:border-[#073997] hover:shadow-lg transition-all duration-300"
                >
                  <div>
                    {item.imageSrc && (
                      <figure className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 border-b border-slate-100">
                        <img
                          src={item.imageSrc}
                          alt={
                            item.imageCaption
                              ? t(item.imageCaption, currentLang)
                              : t(item.title, currentLang)
                          }
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1B42]/75 via-transparent to-transparent" />
                        <figcaption className="absolute bottom-2 left-3 right-3 text-[9px] font-mono font-bold text-white flex items-center justify-between gap-2">
                          <span className="bg-[#0A1B42]/75 backdrop-blur-xs px-2 py-0.5 rounded uppercase tracking-wider">
                            {item.isConceptual
                              ? currentLang === 'mr'
                                ? 'संकल्पनात्मक चित्र'
                                : 'Conceptual Illustration'
                              : currentLang === 'mr'
                              ? 'प्रमाणित प्रादेशिक छायाचित्र'
                              : 'Verified Regional Photo'}
                          </span>
                        </figcaption>
                      </figure>
                    )}

                    <div className="p-6 space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-mono font-bold uppercase text-[#073997]">
                          {t(item.pillarLabel, currentLang)}
                        </span>
                        <ProjectStatusTag status={item.status} lang={currentLang} />
                      </div>
                      <h2 className="text-lg font-black text-[#10285D] font-marathi leading-snug">
                        {t(item.title, currentLang)}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {t(item.description, currentLang)}
                      </p>
                      <div className="pt-2 text-xs text-slate-600 space-y-1 border-t border-slate-100">
                        <p>
                          <strong className="text-slate-800">Authority:</strong>{' '}
                          {t(item.authority, currentLang)}
                        </p>
                        {item.budgetContext && (
                          <p>
                            <strong className="text-slate-800">Context:</strong>{' '}
                            {t(item.budgetContext, currentLang)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="px-6 pb-5">
                    <SourcesDrawer sourceIds={item.sourceIds} lang={currentLang} />
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
