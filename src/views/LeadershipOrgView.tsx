import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, Building2, CheckCircle2, ClipboardList, Users } from 'lucide-react';
import { LeaderPortraitFrame } from '../components/leadership/LeaderPortraitFrame';
import { NagarsevakDirectory } from '../components/leadership/NagarsevakDirectory';
import { AppaAmcheVideoCard } from '../components/media/AppaAmcheVideoCard';
import { SectionHeader } from '../components/common/SectionHeader';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';
import {
  CautionNoteBox,
  SourcesDrawer
} from '../components/common/SourceAttribution';
import { Lang, RouteId, t } from '../data/dossier/types';
import { PRINCIPAL_LEADERS } from '../data/dossier/leadersDossier';
import { CONTENT_COLLECTION_CHECKLIST, ORGANISATION_STRUCTURE } from '../data/dossier/partyAndHistory';

interface LeadershipOrgViewProps {
  currentLang: Lang;
  mode: 'leadership' | 'organisation';
  initialLeaderId?: string;
  onNavigate?: (route: RouteId, subTab?: string) => void;
}

export const LeadershipOrgView: React.FC<LeadershipOrgViewProps> = ({
  currentLang,
  mode,
  initialLeaderId,
  onNavigate
}) => {
  const [selectedLeaderId, setSelectedLeaderId] = useState<string>(
    initialLeaderId && PRINCIPAL_LEADERS.some((l) => l.id === initialLeaderId)
      ? initialLeaderId
      : PRINCIPAL_LEADERS[0].id
  );

  useEffect(() => {
    if (initialLeaderId && PRINCIPAL_LEADERS.some((l) => l.id === initialLeaderId)) {
      setSelectedLeaderId(initialLeaderId);
    }
  }, [initialLeaderId]);

  const activeLeader =
    PRINCIPAL_LEADERS.find((l) => l.id === selectedLeaderId) || PRINCIPAL_LEADERS[0];

  return (
    <div className="w-full bg-white/55">
      {/* Page Banner (Zero Blue Background — Light Canvas + Centered Animated Title) */}
      <section className="relative overflow-hidden bg-[#FAF9F5]/46 text-[#0A1B42] bva-section border-b border-slate-200/80">
        <AmbientMotionBackdrop variant="warm" />
        <div className="bva-container relative z-10">
          <SectionHeader
            as="h1"
            eyebrow={
              mode === 'organisation'
                ? currentLang === 'mr'
                  ? 'संघटना रचना व पदाधिकारी चौकट'
                  : 'OUR ORGANISATION & VERIFIED STRUCTURE'
                : currentLang === 'mr'
                ? 'प्रमुख राजकीय नेतृत्व · प्रमाणित चरित्र अभिलेख'
                : 'LEADERSHIP · VERIFIED PUBLIC PROFILES'
            }
            title={
              mode === 'organisation'
                ? currentLang === 'mr'
                  ? 'बहुजन विकास आघाडी संघटना व प्रादेशिक रचना'
                  : 'BVA Organisational Architecture & Content Checklist'
                : currentLang === 'mr'
                ? 'बविआचे प्रमुख नेतृत्व'
                : 'Principal Political Leadership'
            }
            summary={
              currentLang === 'mr'
                ? 'सर्व नेतृत्व नोंदी अधिकृत निवडणूक अभिलेख, PRS विधीमंडळ ट्रॅकर आणि अधिकृत चरित्रांनुसार स्पष्ट श्रेय-विभाजनासह मांडल्या आहेत. कोणतीही काल्पनिक पदनामे किंवा अपुष्ट नावे वापरलेली नाहीत.'
                : 'All profiles transparently distinguish verified electoral/PRS records from leader biographies and associated charitable trusts. No unverified internal party office-bearer rosters are fabricated.'
            }
            className="!pb-0"
          />
        </div>
      </section>

      {/* Principal Leaders Interactive Profile */}
      <section className="bva-section border-b border-slate-200">
        <div className="bva-container space-y-6">
          {/* Equal-Dimension 3-Leader Studio Roster (Consistent Proportions) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PRINCIPAL_LEADERS.map((leader) => {
              const isSelected = activeLeader.id === leader.id;
              return (
                <button
                  key={leader.id}
                  type="button"
                  onClick={() => setSelectedLeaderId(leader.id)}
                  className={`group rounded-2xl overflow-hidden border text-left transition-all cursor-pointer flex flex-col bg-white ${
                    isSelected
                      ? 'border-[#073997] ring-2 ring-[#073997]/20 shadow-md'
                      : 'border-slate-200 hover:border-[#073997]/60'
                  }`}
                >
                  <LeaderPortraitFrame
                    leaderId={leader.id}
                    src={leader.portraitSrc}
                    alt={t(leader.name, currentLang)}
                    heightClass="h-64 sm:h-72"
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-1.5 border-t border-slate-100">
                    <div>
                      <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#073997]">
                        {t(leader.constituency, currentLang)}
                      </p>
                      <h2 className="text-lg font-black text-[#10285D] font-marathi leading-snug mt-0.5">
                        {t(leader.name, currentLang)}
                      </h2>
                      <p className="text-xs font-semibold text-slate-600 mt-0.5">
                        {t(leader.designation, currentLang)}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Leader Detailed Dossier */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4">
            <div className="lg:col-span-4 space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col items-center">
                <LeaderPortraitFrame
                  leaderId={activeLeader.id}
                  src={activeLeader.portraitSrc}
                  alt={t(activeLeader.name, currentLang)}
                  heightClass="h-80"
                  hoverZoom={false}
                />
                <div className="w-full p-5 border-t border-slate-200 text-center space-y-1">
                  <h2 className="text-xl font-black text-[#10285D] font-marathi">
                    {t(activeLeader.name, currentLang)}
                  </h2>
                  <p className="text-xs font-bold text-[#073997]">
                    {t(activeLeader.designation, currentLang)}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500">
                    {t(activeLeader.constituency, currentLang)}
                  </p>
                </div>
              </div>

              {/* Verified Metrics */}
              <div className="space-y-3">
                {activeLeader.verifiedMetrics.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-[#F5F7FC] p-4 space-y-1"
                  >
                    <p className="text-[11px] font-mono uppercase text-slate-500">
                      {t(m.label, currentLang)}
                    </p>
                    <p className="text-lg font-black text-[#073997] tabular-nums">
                      {t(m.value, currentLang)}
                    </p>
                    <p className="text-xs text-slate-600">{t(m.qualification, currentLang)}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-6">
              {activeLeader.dossierVideoSrc && (
                <div className="space-y-2.5" data-testid="leader-dossier-video-section">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-[#073997]">
                      {currentLang === 'mr'
                        ? 'नेतृत्व संवाद व जनसंपर्क चित्रफीत'
                        : currentLang === 'hi'
                        ? 'नेतृत्व संवाद एवं जनसंपर्क वीडियो'
                        : 'FEATURED LEADER VIDEO'}
                    </p>
                    {activeLeader.dossierVideoTitle && (
                      <p className="text-xs font-bold text-[#10285D] font-marathi truncate max-w-full">
                        {t(activeLeader.dossierVideoTitle, currentLang)}
                      </p>
                    )}
                  </div>
                  <AppaAmcheVideoCard
                    key={activeLeader.id}
                    currentLang={currentLang}
                    src={activeLeader.dossierVideoSrc}
                    ariaLabel={
                      activeLeader.dossierVideoTitle
                        ? t(activeLeader.dossierVideoTitle, currentLang)
                        : t(activeLeader.name, currentLang)
                    }
                    testId={`leader-video-${activeLeader.id}`}
                  />
                </div>
              )}

              <div className="space-y-4">
                <h3 className="text-2xl font-black text-[#10285D] font-marathi">
                  {currentLang === 'mr' ? 'सार्वजनिक जीवन व कार्यपरिचय' : 'Public Life & Documented Record'}
                </h3>
                {activeLeader.biographyParagraphs.map((para, idx) => (
                  <p key={idx} className="text-sm sm:text-base text-slate-700 leading-relaxed">
                    {t(para, currentLang)}
                  </p>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#F5F7FC] p-6 space-y-3">
                <h4 className="text-sm font-black uppercase tracking-wider text-[#073997] flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#B59238]" />
                  <span>{currentLang === 'mr' ? 'प्रमुख कार्यक्षेत्रे' : 'Documented Focus Areas'}</span>
                </h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-800">
                  {activeLeader.focusAreas.map((area, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#073997] shrink-0 mt-0.5" />
                      <span>{t(area, currentLang)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <CautionNoteBox
                title={currentLang === 'mr' ? 'श्रेय व तथ्य पडताळणी टीप' : 'Attribution & Qualification Note'}
                text={t(activeLeader.attributionNote, currentLang)}
              />

              <SourcesDrawer sourceIds={activeLeader.sourceIds} lang={currentLang} defaultOpen={true} />
            </div>
          </div>
        </div>
      </section>

      {/* Organisational Structure & 70 Elected Nagarsevaks Directory */}
      <section className="bva-section bg-[#FAF9F5] border-t border-slate-200/80">
        <div className="bva-container space-y-7">
          <SectionHeader
            eyebrow={currentLang === 'mr' ? 'संघटनात्मक चौकट व ७० नगरसेवक' : 'ORGANISATIONAL FRAMEWORK & 70 NAGARSEVAKS'}
            title={
              currentLang === 'mr'
                ? 'जिल्हा, तालुका, महापालिका व ७० बविआ नगरसेवक यादी'
                : 'Regional Units & 70 Ward-Wise Municipal Nagarsevaks'
            }
          />

          <NagarsevakDirectory currentLang={currentLang} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {ORGANISATION_STRUCTURE.map((unit) => (
              <div
                key={unit.id}
                className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col justify-between space-y-3 h-full"
              >
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#073997]">
                    <Users className="w-4 h-4 text-[#B59238]" />
                    <span>{t(unit.statusNote, currentLang)}</span>
                  </div>
                  <h3 className="text-lg font-black text-[#0A1B42] font-marathi">
                    {t(unit.title, currentLang)}
                  </h3>
                  <p className="bva-body-text">{t(unit.scope, currentLang)}</p>
                </div>
              </div>
            ))}
          </div>

          {onNavigate && (
            <div className="rounded-2xl bg-white text-[#0A1B42] border-2 border-[#0A1B42]/15 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm">
              <div className="space-y-1.5">
                <p className="text-xs font-mono font-bold uppercase tracking-widest text-[#8C6A00]">
                  {currentLang === 'mr' ? 'मध्यवर्ती मुख्यालय व १७ प्रादेशिक केंद्रे' : 'HEAD OFFICE + 17 REGIONAL LISTINGS'}
                </p>
                <h3 className="text-xl sm:text-2xl font-black font-marathi text-[#0A1B42]">
                  जनसंपर्क कार्यालय — BVA Jansampark Karyalay
                </h3>
                <p className="bva-body-text max-w-2xl">
                  {currentLang === 'mr'
                    ? 'विरार मध्यवर्ती कार्यालय आणि वसई, नालासोपारा, नायगाव व बोईसर–पालघर पट्ट्यातील सर्व जनसंपर्क कार्यालयांची नकाशासह निर्देशिका पहा.'
                    : 'Search offices by locality, address, or PIN code, inspect verification statuses, and open Google Maps directions.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('jansampark-karyalay')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[46px] rounded-xl bg-[#FFF033] hover:bg-[#F5E000] text-[#0A1B42] border border-[#0A1B42]/30 text-xs font-extrabold uppercase tracking-wider cursor-pointer shrink-0 transition-colors"
              >
                <Building2 className="w-4 h-4" />
                <span>{currentLang === 'mr' ? 'निर्देशिका उघडा' : 'Open Office Directory'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Content Collection Checklist for Official Party Handover */}
          <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5">
              <ClipboardList className="w-5 h-5 text-[#073997]" />
              <h3 className="text-xl font-black text-[#10285D] font-marathi">
                {currentLang === 'mr'
                  ? 'अधिकृत पक्ष प्रकाशनापूर्वी आवश्यक दस्तऐवज संकलन यादी'
                  : 'Official Content Collection Checklist Before Party Launch'}
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {CONTENT_COLLECTION_CHECKLIST.map((group, gIdx) => (
                <div key={gIdx} className="space-y-2.5">
                  <h4 className="text-sm font-black text-[#073997] uppercase tracking-wide">
                    {t(group.group, currentLang)}
                  </h4>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                    {group.items.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#B59238] shrink-0 mt-2" />
                        <span>{t(item, currentLang)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
