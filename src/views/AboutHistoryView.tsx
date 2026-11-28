import React, { useState } from 'react';
import { Calendar, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { Whistle3DCanvas } from '../components/three/Whistle3DCanvas';
import { EditorialPlate } from '../components/common/EditorialPlate';
import { SectionHeader } from '../components/common/SectionHeader';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';
import {
  CautionNoteBox,
  EditorialAttributionLine,
  SourcesDrawer
} from '../components/common/SourceAttribution';
import { Lang, RouteId, TimelineMilestone, t } from '../data/dossier/types';
import { HISTORICAL_TIMELINE, PARTY_IDENTITY } from '../data/dossier/partyAndHistory';

interface AboutHistoryViewProps {
  currentLang: Lang;
  initialSubTab?: string;
  onNavigate: (route: RouteId, subTab?: string) => void;
}

export const AboutHistoryView: React.FC<AboutHistoryViewProps> = ({
  currentLang,
  initialSubTab,
  onNavigate
}) => {
  const [activeEra, setActiveEra] = useState<'all' | TimelineMilestone['era']>('all');
  const [expandedId, setExpandedId] = useState<string | null>(
    initialSubTab === 'timeline' ? 'eci-registration-2007' : 'vvcmc-2026'
  );

  const filteredTimeline =
    activeEra === 'all'
      ? HISTORICAL_TIMELINE
      : HISTORICAL_TIMELINE.filter((m) => m.era === activeEra);

  const eras: { id: 'all' | TimelineMilestone['era']; label: { mr: string; en: string; hi: string } }[] = [
    { id: 'all', label: { mr: 'सर्व कालखंड', en: 'All Eras', hi: 'सभी कालखंड' } },
    { id: 'pre-registration', label: { mr: 'नोंदणीपूर्व (१९९० चा दशक)', en: 'Pre-Registration', hi: 'पंजीकरण-पूर्व' } },
    { id: 'formation', label: { mr: 'नोंदणी (२००७)', en: 'Registration (2007)', hi: 'पंजीकरण (2007)' } },
    { id: 'municipal', label: { mr: 'महानगरपालिका', en: 'Municipal', hi: 'नगर निगम' } },
    { id: 'assembly', label: { mr: 'विधानसभा', en: 'Assembly', hi: 'विधानसभा' } },
    { id: 'recent', label: { mr: '२०२६ महापालिका', en: '2026 Municipal', hi: '2026 नगर निगम' } }
  ];

  return (
    <div className="w-full bg-white/55">
      {/* Editorial Header (Zero Blue Background — Light Canvas + Centered Animated Title) */}
      <section className="relative overflow-hidden bg-[#FAF9F5] text-[#0A1B42] bva-section border-b border-slate-200/80">
        <AmbientMotionBackdrop variant="warm" />
        <div className="bva-container relative z-10 space-y-10">
          <SectionHeader
            as="h1"
            eyebrow={
              currentLang === 'mr' ? 'बविआ परिचय व ऐतिहासिक प्रवास' : 'ABOUT BVA & HISTORICAL JOURNEY'
            }
            title={t(PARTY_IDENTITY.fullName, currentLang)}
            summary={t(PARTY_IDENTITY.introParagraph, currentLang)}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-4 rounded-2xl bg-white border border-slate-200/90 p-6 sm:p-8 shadow-sm">
              <div className="space-y-2">
                <p className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-[#8C6A00]">
                  {currentLang === 'mr' ? 'अधिकृत पक्ष नोंदणी व ओळख' : 'OFFICIAL PARTY REGISTRATION'}
                </p>
                <p className="bva-body-text">
                  {t(PARTY_IDENTITY.registrationStatus, currentLang)}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                <div className="p-4 rounded-xl bg-[#FAF9F5] border border-slate-200">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8C6A00]">
                    Official Registration Date
                  </p>
                  <p className="font-black text-sm text-[#0A1B42] mt-1">
                    {t(PARTY_IDENTITY.registrationDate, currentLang)}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF9F5] border border-slate-200">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#8C6A00]">
                    Associated Symbol
                  </p>
                  <p className="font-black text-sm text-[#0A1B42] mt-1">
                    {t(PARTY_IDENTITY.symbol, currentLang)}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex items-center justify-center rounded-2xl bg-white border border-slate-200/90 p-4 shadow-sm">
              <Whistle3DCanvas lang={currentLang} variant="about" />
            </div>
          </div>
        </div>
      </section>

      <div className="bva-section-divider" aria-hidden="true" />

      {/* Institutional Identity & Distinctions */}
      <section id="identity" className="bva-section border-b border-slate-200/80 bg-white">
        <div className="bva-container space-y-8">
          <SectionHeader
            eyebrow={
              currentLang === 'mr' ? 'पक्ष ओळख व अचूक ऐतिहासिक वेगळेपण' : 'PARTY IDENTITY & EDITORIAL DISTINCTIONS'
            }
            title={
              currentLang === 'mr'
                ? 'नोंदणीपूर्व प्रादेशिक कार्य, अधिकृत नोंदणी आणि स्वतंत्र संस्था यांतील स्पष्टता'
                : 'Separating Pre-Registration Roots, Formal Registration & Independent Institutions'
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PARTY_IDENTITY.historicalDistinctions.map((dist, idx) => (
              <div key={idx} className="rounded-2xl bg-white border border-slate-200 p-6 space-y-2.5">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#073997] uppercase">
                  <ShieldCheck className="w-4 h-4 text-[#B59238]" />
                  <span>0{idx + 1} · Editorial Standard</span>
                </div>
                <h3 className="text-lg font-black text-[#10285D] font-marathi">
                  {t(dist.title, currentLang)}
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">{t(dist.body, currentLang)}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
            <h3 className="text-base font-black text-[#10285D]">
              {currentLang === 'mr' ? 'प्रमाणित पक्ष ओळख तपशील' : 'Verified Party Registration Summary'}
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <dt className="font-mono uppercase text-slate-500">Status (Cited ECI Filing)</dt>
                <dd className="font-bold text-slate-900 mt-1">{t(PARTY_IDENTITY.registrationStatus, currentLang)}</dd>
              </div>
              <div>
                <dt className="font-mono uppercase text-slate-500">Primary Region</dt>
                <dd className="font-bold text-slate-900 mt-1">{t(PARTY_IDENTITY.regionAssociation, currentLang)}</dd>
              </div>
              <div>
                <dt className="font-mono uppercase text-slate-500">Distinct Party Name Note</dt>
                <dd className="font-bold text-slate-900 mt-1">{t(PARTY_IDENTITY.registeredSpellingNote, currentLang)}</dd>
              </div>
            </dl>
            <figure className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[21/8] shadow-xs mt-4">
              <img
                src="/images/verified/vasai_coast.jpg"
                alt={
                  currentLang === 'mr'
                    ? 'वसई–विरार किनारपट्टी व कोकण भौगोलिक परिसर'
                    : currentLang === 'hi'
                    ? 'वसई–विरार का अरब सागर तट एवं पालघर परिसर'
                    : 'Arabian Sea coastline of the Vasai–Virar sub-region in Palghar district'
                }
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A1B42]/80 via-[#0A1B42]/15 to-transparent" />
              <figcaption className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-white">
                <span className="text-xs sm:text-sm font-bold font-marathi">
                  {currentLang === 'mr'
                    ? 'वसई–विरार सागरी किनारपट्टी व पालघर भौगोलिक परिसर'
                    : currentLang === 'hi'
                    ? 'वसई–विरार अरब सागर तटीय क्षेत्र · पालघर जिला'
                    : 'Vasai–Virar Arabian Sea Coastline · Palghar District'}
                </span>
                <span className="text-[10px] font-mono text-[#FFEB00] hidden sm:inline">
                  19.39°N · 72.81°E
                </span>
              </figcaption>
            </figure>
            <SourcesDrawer sourceIds={['eci-registration-2023-24', 'bva-about', 'ceo-maharashtra']} lang={currentLang} />
          </div>
        </div>
      </section>

      {/* Complete Historical Timeline (1990s–2026) */}
      <section id="timeline" className="bva-section bg-[#FAF9F5]">
        <div className="bva-container space-y-8">
          <SectionHeader
            eyebrow={
              currentLang === 'mr'
                ? `ऐतिहासिक कालरेषा (१९९०–२०२६) · ${HISTORICAL_TIMELINE.length} प्रमुख टप्पे`
                : currentLang === 'hi'
                ? `ऐतिहासिक कालरेखा (1990–2026) · ${HISTORICAL_TIMELINE.length} प्रमुख पड़ाव`
                : `KEY HISTORICAL MILESTONES · 1990–2026 · ${HISTORICAL_TIMELINE.length} RECORDS`
            }
            title={
              currentLang === 'mr'
                ? 'वसई–विरार राजकीय व नागरी प्रवासाचे निवडक प्रमुख टप्पे'
                : currentLang === 'hi'
                ? 'वसई–विरार राजनीतिक एवं नागरिक यात्रा के प्रमुख पड़ाव'
                : 'Selected Institutional & Civic Milestones'
            }
            summary={
              currentLang === 'mr'
                ? 'टीप: येथे पक्षाच्या प्रमुख ऐतिहासिक व नागरी टप्प्यांचे संकलन आहे. सर्व विधानसभा व महापालिका निवडणुकांचे संपूर्ण कालानुक्रमे निकाल स्वतंत्र निवडणूक अभिलेख पृष्ठावर उपलब्ध आहेत.'
                : currentLang === 'hi'
                ? 'नोट: यह कालरेखा प्रमुख संगठनात्मक एवं नागरिक पड़ावों को दर्शाती है। सभी विधानसभा एवं नगर निगम चुनावों के संपूर्ण परिणाम अलग चुनाव अभिलेख पृष्ठ पर उपलब्ध हैं।'
                : 'This showcase highlights key institutional and civic milestones. Complete chronological Assembly and Municipal electoral results are archived on the dedicated Elections page.'
            }
          >
            <div className="flex flex-wrap items-center justify-center gap-2">
              {eras.map((era) => (
                <button
                  key={era.id}
                  type="button"
                  onClick={() => setActiveEra(era.id)}
                  className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap border ${
                    activeEra === era.id
                      ? 'bg-[#FFF033] text-[#0A1B42] border-[#0A1B42]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#0A1B42]/40'
                  }`}
                >
                  {t(era.label, currentLang)}
                </button>
              ))}
            </div>
          </SectionHeader>

          <div className="space-y-5">
            {filteredTimeline.map((item) => {
              const isOpen = expandedId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden transition-colors hover:border-[#073997]/50"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 items-start">
                    <div className="lg:col-span-4 space-y-2.5">
                      <div className="inline-flex items-center gap-2 text-3xl font-black text-[#073997] font-mono tabular-nums">
                        <Calendar className="w-5 h-5 text-[#B59238]" />
                        <span>{item.year}</span>
                      </div>
                      {item.exactDate && (
                        <p className="text-xs font-mono text-slate-500">{item.exactDate}</p>
                      )}
                      <figure className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 border border-slate-200 mt-2">
                        {item.imageSrc ? (
                          <img
                            src={item.imageSrc}
                            alt={t(item.imageCaption, currentLang)}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <EditorialPlate
                            eyebrow={item.year}
                            title={t(item.title, currentLang)}
                            meta={item.exactDate}
                            variant="navy"
                            icon="landmark"
                            className="h-full !p-3.5"
                          />
                        )}
                        <figcaption className="absolute bottom-2 left-2 right-2 text-[9px] font-mono font-bold text-white bg-[#0A1B42]/78 backdrop-blur-xs px-2 py-1 rounded line-clamp-1">
                          {item.isConceptual
                            ? currentLang === 'mr'
                              ? 'संकल्पनात्मक चित्र'
                              : 'Conceptual Illustration'
                            : currentLang === 'mr'
                            ? 'प्रमाणित प्रादेशिक छायाचित्र'
                            : 'Verified Regional Photo'}
                        </figcaption>
                      </figure>
                    </div>

                    <div className="lg:col-span-8 space-y-3">
                      <EditorialAttributionLine status={item.contentStatus} lang={currentLang} extra={item.era} />
                      <h3 className="text-xl sm:text-2xl font-black text-[#10285D] font-marathi">
                        {t(item.title, currentLang)}
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed">{t(item.summary, currentLang)}</p>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : item.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#073997] hover:text-[#10285D] cursor-pointer"
                      >
                        <span>{isOpen ? 'Hide Historical Context' : 'Read Detailed Record'}</span>
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {isOpen && (
                        <div className="pt-3 border-t border-slate-100 space-y-4">
                          <p className="text-sm text-slate-700 leading-relaxed">{t(item.detail, currentLang)}</p>
                          {item.reconciliationNote && (
                            <CautionNoteBox
                              title={currentLang === 'mr' ? 'संख्यात्मक ताळमेळ टीप' : 'Reconciliation Disclosure'}
                              text={t(item.reconciliationNote, currentLang)}
                            />
                          )}
                          {item.relatedRoute && (
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate(
                                  item.relatedRoute!,
                                  item.id === 'vvcmc-2026' ? 'nagarsevaks' : undefined
                                )
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#073997] hover:underline cursor-pointer"
                            >
                              {item.id === 'vvcmc-2026'
                                ? currentLang === 'mr'
                                  ? '७० बविआ नगरसेवक यादी पहा →'
                                  : currentLang === 'hi'
                                  ? '70 बविआ नगरसेवक सूची देखें →'
                                  : 'View 70 BVA Nagarsevaks Roster →'
                                : currentLang === 'mr'
                                ? 'संबंधित विभाग पहा →'
                                : currentLang === 'hi'
                                ? 'संबंधित अनुभाग देखें →'
                                : 'Explore related section →'}
                            </button>
                          )}
                          <SourcesDrawer sourceIds={item.sourceIds} lang={currentLang} defaultOpen={true} />
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
