import React, { useEffect, useState } from 'react';
import { Building2, Clock, Landmark, MapPin, ShieldCheck } from 'lucide-react';
import { SuryaWater3D } from '../components/three/SuryaWater3D';
import { EditorialPlate } from '../components/common/EditorialPlate';
import { SectionHeader } from '../components/common/SectionHeader';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';
import {
  CautionNoteBox,
  EditorialAttributionLine,
  ProjectStatusTag,
  SourcesDrawer
} from '../components/common/SourceAttribution';
import { Lang, t } from '../data/dossier/types';
import { DEVELOPMENT_PROJECTS } from '../data/dossier/developmentDossier';

interface DevelopmentViewProps {
  currentLang: Lang;
  initialProjectId?: string;
}

export const DevelopmentView: React.FC<DevelopmentViewProps> = ({
  currentLang,
  initialProjectId
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialProjectId && DEVELOPMENT_PROJECTS.some((p) => p.id === initialProjectId)
      ? initialProjectId
      : DEVELOPMENT_PROJECTS[0].id
  );

  useEffect(() => {
    if (initialProjectId && DEVELOPMENT_PROJECTS.some((p) => p.id === initialProjectId)) {
      setSelectedId(initialProjectId);
    }
  }, [initialProjectId]);

  const activeProject =
    DEVELOPMENT_PROJECTS.find((p) => p.id === selectedId) || DEVELOPMENT_PROJECTS[0];

  return (
    <div className="w-full bg-white">
      {/* Banner (Zero Blue Background — Light Canvas + Centered Animated Title) */}
      <section className="relative overflow-hidden bg-[#FAF9F5] text-[#0A1B42] bva-section border-b border-slate-200/80">
        <AmbientMotionBackdrop variant="warm" />
        <div className="bva-container relative z-10">
          <SectionHeader
            as="h1"
            eyebrow={
              currentLang === 'mr'
                ? 'वसई–विरारचा विकास · ७ पायाभूत क्षेत्रे'
                : 'DEVELOPMENT OF VASAI–VIRAR · SEVEN INFRASTRUCTURE SECTORS'
            }
            title={
              currentLang === 'mr'
                ? 'पायाभूत सुविधा, प्राधिकरण श्रेय व सत्यस्थिती अभिलेख'
                : 'Infrastructure Dossiers with Transparent Agency Attribution'
            }
            summary={
              currentLang === 'mr'
                ? 'प्रत्येक प्रकल्पासाठी अंमलबजावणी यंत्रणा (MMRDA, VVCMC, MSEDCL), निधी प्राधिकरण, राजकीय पाठपुरावा, सद्यस्थिती आणि अधिकृत स्रोत स्वतंत्रपणे दर्शवले आहेत.'
                : 'Every project dossier explicitly distinguishes implementing authorities (MMRDA, VVCMC, MSEDCL), funding agencies, political advocacy context, verified status, and unresolved civic challenges.'
            }
            className="!pb-0"
          />
        </div>
      </section>

      {/* Project Selector Strip */}
      <div className="sticky top-[84px] sm:top-[96px] z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="bva-container py-3 flex items-center gap-2 overflow-x-auto">
          {DEVELOPMENT_PROJECTS.map((proj) => (
            <button
              key={proj.id}
              type="button"
              onClick={() => setSelectedId(proj.id)}
              className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 transition-colors border ${
                activeProject.id === proj.id
                  ? 'bg-[#FFF033] text-[#0A1B42] border-[#0A1B42]'
                  : 'bg-[#FAF9F5] text-[#0A1B42] border-slate-200 hover:border-[#0A1B42]/40'
              }`}
            >
              {t(proj.sectorLabel, currentLang)}
            </button>
          ))}
        </div>
      </div>

      {/* Active 13-Point Project Dossier */}
      <section className="py-12 lg:py-16">
        <div className="bva-container space-y-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <ProjectStatusTag status={activeProject.projectStatus} lang={currentLang} />
              <EditorialAttributionLine status={activeProject.contentStatus} lang={currentLang} />
            </div>

            <h2 className="text-2xl sm:text-4xl font-black text-[#10285D] font-marathi leading-tight">
              {t(activeProject.title, currentLang)}
            </h2>

            <p className="text-base text-slate-700 leading-relaxed max-w-4xl">
              {t(activeProject.shortSummary, currentLang)}
            </p>
          </div>

          {/* 3D Surya Water Supply Interactive Visualizer (on Surya Water dossier) */}
          {activeProject.has3DViewer && <SuryaWater3D lang={currentLang} />}

          {/* Key Verified Facts Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {activeProject.keyFacts.map((fact, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-[#F5F7FC] p-4 space-y-1"
              >
                <p className="text-[11px] font-mono uppercase text-slate-500">
                  {t(fact.label, currentLang)}
                </p>
                <p className="text-sm font-black text-[#10285D] leading-snug">
                  {t(fact.value, currentLang)}
                </p>
              </div>
            ))}
          </div>

          {/* Structured Governance & Background Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-2xl border border-slate-200 p-6 space-y-4">
                <h3 className="text-lg font-black text-[#10285D] font-marathi">
                  {currentLang === 'mr'
                    ? 'प्राधिकरण, निधी व ऐतिहासिक पार्श्वभूमी'
                    : 'Authority Separation & Historical Context'}
                </h3>

                <dl className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <Building2 className="w-4 h-4 text-[#073997] shrink-0 mt-1" />
                    <div>
                      <dt className="text-xs font-mono uppercase text-slate-500">
                        Implementing Authority
                      </dt>
                      <dd className="font-bold text-slate-900 mt-0.5">
                        {t(activeProject.implementingAuthority, currentLang)}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Landmark className="w-4 h-4 text-[#B59238] shrink-0 mt-1" />
                    <div>
                      <dt className="text-xs font-mono uppercase text-slate-500">
                        Funding Authority
                      </dt>
                      <dd className="font-bold text-slate-900 mt-0.5">
                        {t(activeProject.fundingAuthority, currentLang)}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <ShieldCheck className="w-4 h-4 text-[#073997] shrink-0 mt-1" />
                    <div>
                      <dt className="text-xs font-mono uppercase text-slate-500">
                        Political Association (Separated from Execution)
                      </dt>
                      <dd className="text-slate-700 mt-0.5">
                        {t(activeProject.politicalAssociation, currentLang)}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#073997] shrink-0 mt-1" />
                    <div>
                      <dt className="text-xs font-mono uppercase text-slate-500">
                        Geographic Coverage
                      </dt>
                      <dd className="text-slate-700 mt-0.5">{t(activeProject.location, currentLang)}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#073997] shrink-0 mt-1" />
                    <div>
                      <dt className="text-xs font-mono uppercase text-slate-500">Timeline / Period</dt>
                      <dd className="font-mono text-xs font-bold text-slate-800 mt-0.5">
                        {activeProject.period}
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-slate-200 p-6 space-y-2.5">
                <h3 className="text-lg font-black text-[#10285D] font-marathi">
                  {currentLang === 'mr' ? 'ऐतिहासिक पार्श्वभूमी' : 'Historical Background'}
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {t(activeProject.historicalBackground, currentLang)}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <figure className="rounded-2xl overflow-hidden border border-slate-200 bg-[#FAF9F5] shadow-sm">
                {activeProject.imageSrc ? (
                  <div
                    className={`relative w-full overflow-hidden ${
                      activeProject.id === 'surya-water-supply'
                        ? 'aspect-square bg-[#FAF9F5] p-2'
                        : 'aspect-[16/10]'
                    }`}
                  >
                    <img
                      src={activeProject.imageSrc}
                      data-testid="dev-active-project-image"
                      alt={t(activeProject.imageCaption, currentLang)}
                      className={
                        activeProject.id === 'surya-water-supply'
                          ? 'w-full h-full object-contain rounded-xl'
                          : 'w-full h-full object-cover'
                      }
                    />
                    {activeProject.id !== 'surya-water-supply' && (
                      <span className="absolute bottom-2.5 left-3 text-[10px] font-mono font-bold uppercase tracking-wider text-white bg-[#0A1B42]/78 backdrop-blur-xs px-2.5 py-0.5 rounded">
                        {activeProject.isConceptual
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
                    eyebrow={`${activeProject.projectStatus.toUpperCase()} · ${t(activeProject.sectorLabel, currentLang)}`}
                    title={t(activeProject.title, currentLang)}
                    meta={activeProject.period}
                    note={
                      currentLang === 'mr'
                        ? 'प्रस्तावित / नोंदीत प्रकल्प — कोणतेही अप्रमाणित किंवा दुसऱ्या इमारतीचे छायाचित्र वापरलेले नाही.'
                        : 'Documented proposal / dossier record — no unrelated or duplicate stock photography displayed.'
                    }
                    variant="gold"
                    icon="landmark"
                    className="h-56"
                  />
                )}
                <figcaption className="px-4 py-3 text-xs text-slate-600 bg-[#F5F7FC] border-t border-slate-200 leading-relaxed">
                  {t(activeProject.imageCaption, currentLang)}
                </figcaption>
              </figure>

              <CautionNoteBox
                title={currentLang === 'mr' ? 'तथ्य-अचूकता व मर्यादा टीप' : 'Editorial Caution & Limitations'}
                text={t(activeProject.cautionNote, currentLang)}
              />

              <div className="rounded-2xl border border-slate-200 p-5 bg-white">
                <SourcesDrawer
                  sourceIds={activeProject.sourceIds}
                  lang={currentLang}
                  defaultOpen={true}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
