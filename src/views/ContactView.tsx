import React from 'react';
import { Building2, ExternalLink, Globe, MapPin, ShieldAlert } from 'lucide-react';
import { CautionNoteBox, SourcesDrawer } from '../components/common/SourceAttribution';
import { SectionHeader } from '../components/common/SectionHeader';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';
import { Lang, t } from '../data/dossier/types';
import { PARTY_IDENTITY } from '../data/dossier/partyAndHistory';

interface ContactViewProps {
  currentLang: Lang;
}

/**
 * Purely Informational Contact & Public Reference Page.
 * Strictly ZERO submission forms, ZERO inputs, ZERO grievance tracking, ZERO login/CMS.
 */
export const ContactView: React.FC<ContactViewProps> = ({ currentLang }) => {
  const officialPortals = [
    {
      title: {
        mr: 'वसई–विरार शहर महानगरपालिका (VVCMC)',
        en: 'Vasai–Virar City Municipal Corporation (VVCMC)',
        hi: 'वसई–विरार शहर महानगरपालिका (VVCMC)'
      },
      desc: {
        mr: 'नागरी सेवा, सार्वजनिक बांधकाम (PWD), आरोग्य व क्रीडा विभागाचे अधिकृत महापालिका पोर्टल.',
        en: 'Official municipal portal for civic services, PWD works, healthcare, and sports facilities.',
        hi: 'नागरिक सेवाओं, PWD कार्यों, स्वास्थ्य और खेल सुविधाओं का आधिकारिक नगर निगम पोर्टल।'
      },
      url: 'https://vvcmc.in/'
    },
    {
      title: {
        mr: 'पालघर जिल्हा प्रशासन अधिकृत पोर्टल',
        en: 'Palghar District Administration',
        hi: 'पालघर जिला प्रशासन पोर्टल'
      },
      desc: {
        mr: 'जिल्हाधिकारी कार्यालय, लोकप्रतिनिधी निर्देशिका आणि निवडणूक फॉर्म-२० राजपत्रे.',
        en: 'District collectorate, elected representatives directory, and official Form-20 sheets.',
        hi: 'जिला प्रशासन, जनप्रतिनिधि निर्देशिका और आधिकारिक चुनाव फॉर्म-20 अभिलेख।'
      },
      url: 'https://palghar.gov.in/'
    },
    {
      title: {
        mr: 'मुंबई महानगर प्रदेश विकास प्राधिकरण (MMRDA)',
        en: 'MMRDA — Regional Infrastructure Portal',
        hi: 'MMRDA — क्षेत्रीय बुनियादी ढांचा पोर्टल'
      },
      desc: {
        mr: '४०३ MLD सूर्य प्रादेशिक पाणीपुरवठा योजना व महानगर पायाभूत प्रकल्पांच्या अधिकृत नोंदी.',
        en: 'Official engineering portal for the 403 MLD Surya Regional Water Supply Scheme and MMR transit projects.',
        hi: '403 MLD सूर्य क्षेत्रीय जल आपूर्ति योजना और MMR परियोजनाओं का आधिकारिक पोर्टल।'
      },
      url: 'https://mmrda.maharashtra.gov.in/en/node/3366'
    },
    {
      title: {
        mr: 'मुख्य निवडणूक अधिकारी (CEO Maharashtra) व SEC',
        en: 'CEO Maharashtra & State Election Commission',
        hi: 'मुख्य निर्वाचन अधिकारी (CEO) एवं राज्य निर्वाचन आयोग'
      },
      desc: {
        mr: 'अधिकृत विधानसभा, लोकसभा व महानगरपालिका निवडणूक निकाल व पक्ष नोंदणी विवरणपत्रे.',
        en: 'Statutory portals for Assembly, Parliamentary and Municipal election results and party filings.',
        hi: 'विधानसभा, लोकसभा और नगर निगम चुनाव परिणामों तथा दल अभिलेखों का आधिकारिक पोर्टल।'
      },
      url: 'https://ceoelection.maharashtra.gov.in/'
    },
    {
      title: {
        mr: 'महावितरण (MSEDCL) वीज सेवा पोर्टल',
        en: 'MSEDCL (Mahavitaran) Electricity Utility Portal',
        hi: 'महावितरण (MSEDCL) विद्युत सेवा पोर्टल'
      },
      desc: {
        mr: 'वसई–विरारमधील राज्य वीज वितरण व ग्राहक सेवांसाठी अधिकृत शासकीय महावितरण पोर्टल.',
        en: 'Official Maharashtra state electricity distribution utility portal serving Vasai–Virar.',
        hi: 'वसई–विरार में विद्युत आपूर्ति व ग्राहक सेवाओं का आधिकारिक महावितरण पोर्टल।'
      },
      url: 'https://www.mahadiscom.in/'
    },
    {
      title: {
        mr: 'बविआ अधिकृत वेब संदर्भ (bahujanvikasaghadi.com)',
        en: 'BVA Official Reference Website',
        hi: 'बविआ आधिकारिक वेबसाइट संदर्भ'
      },
      desc: {
        mr: 'बहुजन विकास आघाडीच्या सार्वजनिक परिचय व ऐतिहासिक नोंदींसाठी संदर्भित अधिकृत संकेतस्थळ.',
        en: 'Referenced public party website for official historical statements and updates.',
        hi: 'बहुजन विकास आघाडी के सार्वजनिक परिचय और ऐतिहासिक अभिलेखों का संदर्भ।'
      },
      url: 'https://www.bahujanvikasaghadi.com/about.html'
    }
  ];

  return (
    <div className="w-full bg-white">
      {/* Header (Zero Blue Background — Light Canvas + Centered Animated Title) */}
      <section className="relative overflow-hidden bg-[#FAF9F5] text-[#0A1B42] bva-section border-b border-slate-200/80">
        <AmbientMotionBackdrop variant="warm" />
        <div className="bva-container relative z-10">
          <SectionHeader
            as="h1"
            eyebrow={
              currentLang === 'mr' ? 'संपर्क माहिती व अधिकृत संदर्भ' : 'CONTACT & VERIFIED PUBLIC PORTALS'
            }
            title={
              currentLang === 'mr'
                ? 'प्रमाणित सार्वजनिक माहिती व शासकीय दुवे'
                : 'Verified Public Information & Official Directories'
            }
            summary={
              currentLang === 'mr'
                ? 'या माहितीपूर्ण संकेतस्थळावर कोणताही तक्रार अर्ज, सदस्य नोंदणी फॉर्म, लॉगिन किंवा वैयक्तिक माहिती संकलन नाही. सर्व अधिकृत नागरी व निवडणूक सेवांसाठी खालील प्रमाणित पोर्टल्सचा संदर्भ दिला आहे.'
                : 'This informational showcase contains strictly no contact forms, grievance intake, registrations, or user accounts. Use the verified public records and statutory portals below.'
            }
            className="!pb-0"
          />
        </div>
      </section>

      <section className="bva-section bg-white">
        <div className="bva-container space-y-10">
          {/* Historical Filing Address + Independent Concept Disclosure */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-[#FAF9F5] p-6 sm:p-8 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#0A1B42] uppercase">
                  <MapPin className="w-4 h-4 text-[#B59238]" />
                  <span>Historical ECI Filing Address (2023–24 Record)</span>
                </div>
                <h2 className="text-2xl font-black text-[#0A1B42] font-marathi">
                  {t(PARTY_IDENTITY.fullName, currentLang)}
                </h2>
                <p className="bva-body-text font-medium">
                  {t(PARTY_IDENTITY.filingAddressHistorical, currentLang)}
                </p>

                <CautionNoteBox
                  title={
                    currentLang === 'mr'
                      ? 'अधिकृत कार्यालयीन संपर्क पडताळणी टीप'
                      : 'Operational Headquarters & Contact Verification Notice'
                  }
                  text={
                    currentLang === 'mr'
                      ? 'वरील पत्ता २०२३–२४ च्या निवडणूक आयोग विवरणपत्रात नोंदवलेला आहे. अधिकृत पक्ष प्रकाशनापूर्वी अद्ययावत मध्यवर्ती कार्यालयाचा पत्ता, दूरध्वनी क्रमांक आणि अधिकृत ईमेल पक्ष कार्यालयाकडून प्रमाणित करून अद्ययावत करावा.'
                      : 'The address shown above appears in the cited 2023–24 Election Commission contribution filing. Current operational headquarters address, telephone numbers, and official party email addresses are intentionally left unfabricated until directly confirmed by BVA leadership.'
                  }
                />
              </div>

              <SourcesDrawer sourceIds={['eci-registration-2023-24', 'bva-about']} lang={currentLang} />
            </div>

            <div className="lg:col-span-5 rounded-2xl border-2 border-[#0A1B42]/15 bg-white text-[#0A1B42] p-6 sm:p-8 flex flex-col justify-between space-y-4 shadow-sm">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-bold text-[#8C6A00] uppercase">
                  <ShieldAlert className="w-4 h-4 text-[#0A1B42]" />
                  <span>Presentation Scope & Ethics</span>
                </div>
                <h3 className="text-xl font-black font-marathi text-[#0A1B42]">
                  {currentLang === 'mr'
                    ? 'स्वतंत्र संकल्पना सादरीकरण'
                    : 'Independent Concept Disclosure'}
                </h3>
                <p className="bva-body-text">
                  {t(PARTY_IDENTITY.conceptDisclosure, currentLang)}
                </p>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700 pt-4 border-t border-slate-200">
                <li className="flex items-start gap-2">
                  <Building2 className="w-4 h-4 text-[#0A1B42] shrink-0 mt-0.5" />
                  <span>Zero login, signup, CMS, database, or administrative portal.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Globe className="w-4 h-4 text-[#0A1B42] shrink-0 mt-0.5" />
                  <span>Zero public submission forms, polls, comments, or donation collection.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Official Regional & Government Links */}
          <div className="space-y-5">
            <h2 className="text-2xl font-black text-[#10285D] font-marathi">
              {currentLang === 'mr' ? 'अधिकृत शासकीय व प्रादेशिक संकेतस्थळे' : 'Authoritative Public & Regional Portals'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {officialPortals.map((portal) => (
                <a
                  key={portal.url}
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#073997] transition-colors flex flex-col justify-between space-y-3 group"
                >
                  <div className="space-y-2">
                    <h3 className="text-base font-black text-[#10285D] font-marathi group-hover:text-[#073997]">
                      {t(portal.title, currentLang)}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {t(portal.desc, currentLang)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#073997]">
                    <span>Visit Official Portal</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
