import React, { useEffect, useState } from 'react';
import { Building2, MapPin, Trophy } from 'lucide-react';
import { EditorialPlate } from '../components/common/EditorialPlate';
import { SectionHeader } from '../components/common/SectionHeader';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';
import {
  CautionNoteBox,
  EditorialAttributionLine,
  SourcesDrawer
} from '../components/common/SourceAttribution';
import { Lang, t } from '../data/dossier/types';
import { WORK_CATEGORIES } from '../data/dossier/workDossier';

interface WorkViewProps {
  currentLang: Lang;
  initialSubTab?: string;
}

export const WorkView: React.FC<WorkViewProps> = ({ currentLang, initialSubTab }) => {
  const [activeId, setActiveId] = useState<string>(
    initialSubTab && WORK_CATEGORIES.some((c) => c.id === initialSubTab)
      ? initialSubTab
      : WORK_CATEGORIES[0].id
  );

  useEffect(() => {
    if (initialSubTab && WORK_CATEGORIES.some((c) => c.id === initialSubTab)) {
      setActiveId(initialSubTab);
    }
  }, [initialSubTab]);

  const activeCategory = WORK_CATEGORIES.find((c) => c.id === activeId) || WORK_CATEGORIES[0];

  return (
    <div className="w-full bg-white">
      {/* Header (Zero Blue Background — Light Canvas + Centered Animated Title) */}
      <section className="relative overflow-hidden bg-[#FAF9F5] text-[#0A1B42] bva-section border-b border-slate-200/80">
        <AmbientMotionBackdrop variant="sports" />
        <div className="bva-container relative z-10">
          <SectionHeader
            as="h1"
            eyebrow={
              currentLang === 'mr'
                ? 'युवा, शिक्षण आणि क्रीडा · वसई–विरार'
                : currentLang === 'hi'
                ? 'युवा, शिक्षा एवं खेल · वसई–विरार'
                : 'YOUTH, EDUCATION & SPORTS · VASAI–VIRAR'
            }
            title={
              currentLang === 'mr'
                ? 'शिक्षण, संधी व वसई कला-क्रीडा महोत्सव'
                : currentLang === 'hi'
                ? 'शिक्षा, अवसर एवं वसई कला-क्रीडा महोत्सव'
                : 'Education & Vasai Kala-Krida Mahotsav'
            }
            summary={
              currentLang === 'mr'
                ? 'बविआ नेतृत्व, संलग्न शैक्षणिक संस्था (जसे की VIVA ठाकूर चॅरिटेबल ट्रस्ट) आणि वसई–विरार महानगरपालिकेच्या क्रीडा विभागातील उपक्रमांचे पारदर्शक व स्वतंत्र वर्गीकरण.'
                : 'Transparently separates initiatives described in party/leader biographies, separate educational trusts (such as VIVA Thakur Charitable Trust), and statutory municipal departments (VVCMC Sports Dept).'
            }
            className="!pb-0"
          />
        </div>
      </section>

      {/* Sticky Sub-Navigation Tabs */}
      <div className="sticky top-[84px] sm:top-[96px] z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="bva-container py-3 flex items-center justify-center gap-2 overflow-x-auto">
          {WORK_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveId(cat.id)}
              className={`px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 transition-colors border ${
                activeCategory.id === cat.id
                  ? 'bg-[#FFF033] text-[#0A1B42] border-[#0A1B42]'
                  : 'bg-[#FAF9F5] text-[#0A1B42] border-slate-200 hover:border-[#0A1B42]/40'
              }`}
            >
              {t(cat.title, currentLang)}
            </button>
          ))}
        </div>
      </div>

      {/* Active Work Chapter */}
      <section className="py-12 lg:py-18">
        <div className="bva-container space-y-10">
          {/* Chapter Intro Hero */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#073997]">
                {t(activeCategory.subtitle, currentLang)}
              </p>
              <h2 className="text-3xl sm:text-4xl font-black text-[#10285D] font-marathi">
                {t(activeCategory.title, currentLang)}
              </h2>
              <p className="text-base text-slate-700 leading-relaxed">
                {t(activeCategory.intro, currentLang)}
              </p>
              <CautionNoteBox
                title={currentLang === 'mr' ? 'संस्थात्मक श्रेय स्पष्टीकरण' : 'Institutional Attribution Notice'}
                text={t(activeCategory.attributionNotice, currentLang)}
              />
            </div>

            <div className="lg:col-span-5">
              <figure className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
                {activeCategory.imageSrc ? (
                  <div
                    className={`relative w-full overflow-hidden ${
                      activeCategory.id === 'sports' ? 'bg-[#073997]/5' : 'aspect-[16/10]'
                    }`}
                  >
                    <img
                      src={activeCategory.imageSrc}
                      alt={t(activeCategory.imageCaption, currentLang)}
                      className={
                        activeCategory.id === 'sports'
                          ? 'w-full h-auto block'
                          : 'w-full h-full object-cover'
                      }
                    />
                    {activeCategory.id !== 'sports' && (
                      <span className="absolute bottom-2.5 left-3 text-[10px] font-mono font-bold uppercase tracking-wider text-white bg-[#0A1B42]/78 backdrop-blur-xs px-2.5 py-0.5 rounded">
                        {activeCategory.isConceptual
                          ? currentLang === 'mr'
                            ? 'संकल्पनात्मक चित्र'
                            : 'Conceptual Illustration'
                          : currentLang === 'mr'
                          ? 'प्रमाणित प्रादेशिक छायाचित्र'
                          : 'Verified Regional Photo'}
                      </span>
                    )}
                  </div>
                ) : (
                  <EditorialPlate
                    eyebrow={
                      currentLang === 'mr'
                        ? 'अधिकृत कार्य अभिलेख'
                        : currentLang === 'hi'
                        ? 'आधिकारिक कार्य अभिलेख'
                        : 'VERIFIED WORK CHAPTER'
                    }
                    title={t(activeCategory.title, currentLang)}
                    meta={t(activeCategory.subtitle, currentLang)}
                    note={
                      currentLang === 'mr'
                        ? 'शून्य-पुनरावृत्ती धोरण: प्रत्येक विभागासाठी स्वतंत्र प्रमाणित छायाचित्र.'
                        : 'Zero-Repetition Policy: Photographs assigned to other chapters are not duplicated here.'
                    }
                    variant="navy"
                    icon="shield"
                    className="h-64 sm:h-72"
                  />
                )}
                <figcaption className="px-4 py-3 text-xs text-slate-600 bg-[#F5F7FC] border-t border-slate-200 leading-relaxed">
                  {t(activeCategory.imageCaption, currentLang)}
                </figcaption>
              </figure>
            </div>
          </div>

          {/* Separate Statutory Municipal Sports Box (Zero Blue Background — Light Ivory-Gold Card) */}
          {activeCategory.separateMunicipalBox && (
            <div className="rounded-3xl bg-[#FAF9F5] text-[#0A1B42] border-2 border-[#0A1B42]/15 p-6 sm:p-8 space-y-6 shadow-sm">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#8C6A00] uppercase tracking-wider">
                        <Trophy className="w-4 h-4 text-[#0A1B42]" />
                        <span>{t(activeCategory.separateMunicipalBox.authority, currentLang)}</span>
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-slate-500">
                        Separate Municipal Record (VVCMC)
                      </span>
                    </div>
                    <h3 className="text-2xl font-black font-marathi text-[#0A1B42]">
                      {t(activeCategory.separateMunicipalBox.title, currentLang)}
                    </h3>
                    <p className="bva-body-text">
                      {t(activeCategory.separateMunicipalBox.summary, currentLang)}
                    </p>
                  </div>
                </div>

                {activeCategory.separateMunicipalBox.imageSrc && (
                  <figure className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 bg-white flex flex-col justify-between">
                    <img
                      src={activeCategory.separateMunicipalBox.imageSrc}
                      alt={
                        activeCategory.separateMunicipalBox.imageCaption
                          ? t(activeCategory.separateMunicipalBox.imageCaption, currentLang)
                          : t(activeCategory.separateMunicipalBox.title, currentLang)
                      }
                      className="w-full aspect-[16/10] object-cover"
                      loading="lazy"
                    />
                    {activeCategory.separateMunicipalBox.imageCaption && (
                      <figcaption className="px-3.5 py-2.5 text-[11px] text-slate-600 border-t border-slate-200 bg-[#FAF9F5]">
                        {t(activeCategory.separateMunicipalBox.imageCaption, currentLang)}
                      </figcaption>
                    )}
                  </figure>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                {activeCategory.separateMunicipalBox.metrics.map((m, idx) => (
                  <div key={idx} className="rounded-xl bg-white border border-slate-200 p-4 shadow-2xs">
                    <p className="text-2xl font-black text-[#0A1B42] tabular-nums">{m.value}</p>
                    <p className="text-xs text-slate-600 mt-1">{t(m.label, currentLang)}</p>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-xl p-4 border border-slate-200 text-slate-900">
                <SourcesDrawer
                  sourceIds={activeCategory.separateMunicipalBox.sourceIds}
                  lang={currentLang}
                />
              </div>
            </div>
          )}

          {/* Individual Highlights Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activeCategory.highlights.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <EditorialAttributionLine status={item.contentStatus} lang={currentLang} />
                  <h3 className="text-xl font-black text-[#10285D] font-marathi leading-snug">
                    {t(item.title, currentLang)}
                  </h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-[#073997]" />
                      <span>{t(item.organizer, currentLang)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#B59238]" />
                      <span>{t(item.location, currentLang)}</span>
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-500">{t(item.period, currentLang)}</p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {t(item.description, currentLang)}
                  </p>
                </div>

                <SourcesDrawer sourceIds={item.sourceIds} lang={currentLang} />
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
