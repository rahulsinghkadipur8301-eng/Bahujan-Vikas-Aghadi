import React from 'react';
import { ArrowUp, ExternalLink } from 'lucide-react';
import { BvaEmblem } from './BvaEmblem';
import { ExpandableDisclosure } from './common/ExpandableDisclosure';
import { Lang, RouteId, t } from '../data/dossier/types';
import { PARTY_IDENTITY } from '../data/dossier/partyAndHistory';

interface FooterProps {
  currentLang: Lang;
  onNavigate: (route: RouteId, subTab?: string, originSectionId?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ currentLang, onNavigate }) => {
  // Streamlined 8-link portal directory
  const navColumns: { label: { mr: string; en: string; hi: string }; route: RouteId; subTab?: string }[] = [
    { label: { mr: 'मुख्यपृष्ठ', en: 'Home', hi: 'मुख्य पृष्ठ' }, route: 'home' },
    { label: { mr: 'बविआ परिचय व इतिहास', en: 'About & History', hi: 'परिचय एवं इतिहास' }, route: 'about' },
    { label: { mr: 'प्रमुख नेतृत्व', en: 'Leadership', hi: 'नेतृत्व' }, route: 'leadership' },
    { label: { mr: 'जनसंपर्क कार्यालय', en: 'Jansampark Offices', hi: 'जनसंपर्क कार्यालय' }, route: 'jansampark-karyalay' },
    { label: { mr: 'शिक्षण व कला-क्रीडा', en: 'Education & Kala-Krida', hi: 'शिक्षा एवं कला-क्रीडा' }, route: 'work' },
    { label: { mr: 'वसई–विरार विकास', en: 'Development', hi: 'विकास' }, route: 'development' },
    { label: { mr: 'निवडणुका व निकाल', en: 'Elections', hi: 'चुनाव' }, route: 'elections' },
    { label: { mr: 'वसई–विरार पर्यटन नकाशा', en: 'Explore Vasai–Virar', hi: 'वसई–विरार पर्यटन' }, route: 'explore' }
  ];

  const officialPortals = [
    { label: 'VVCMC Official Portal', url: 'https://vvcmc.in/' },
    { label: 'MMRDA Surya Water Scheme', url: 'https://mmrda.maharashtra.gov.in/en/node/3366' },
    { label: 'CEO Maharashtra Elections', url: 'https://ceoelection.maharashtra.gov.in/' },
    { label: 'Maharashtra State Election Commission', url: 'https://mahasec.maharashtra.gov.in/' },
    { label: 'Palghar District Administration', url: 'https://palghar.gov.in/' }
  ];

  return (
    <footer className="relative z-10 w-full bg-[#F4F2EC]/88 backdrop-blur-xs text-[#0A1B42] pt-12 sm:pt-16 pb-28 md:pb-12 border-t-2 border-[#0A1B42]/20 overflow-hidden">
      {/* Subtle architectural top signature #FFF033 / dark-blue hairline */}
      <div
        aria-hidden="true"
        className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-[#FFF033] to-transparent"
      />

      <div className="bva-container relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10 pb-10 border-b border-[#0A1B42]/12">
          {/* Column 1: Identity */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <BvaEmblem size={46} />
              <div>
                <p className="text-lg font-black text-[#0A1B42] font-marathi leading-tight">
                  बहुजन विकास आघाडी
                </p>
                <p className="text-[11px] font-black text-[#073997] tracking-widest uppercase font-display">
                  BAHUJAN VIKAS AAGHADI
                </p>
                <p className="text-[10.5px] font-semibold text-[#526075] tracking-wider uppercase">
                  VASAI · VIRAR · NALASOPARA · PALGHAR
                </p>
              </div>
            </div>

            <p className="text-[14.5px] text-[#334155] leading-relaxed max-w-md font-marathi">
              {currentLang === 'en'
                ? 'A local political party serving the people of Vasai, Virar, Nalasopara, and Palghar — focused on water supply, education, sports, and everyday civic services.'
                : t(PARTY_IDENTITY.introParagraph, currentLang)}
            </p>

            <div className="text-[12px] font-mono text-[#526075] space-y-1">
              <p>ECI Registration Date: 6 March 2007 · Symbol: Whistle (शिट्टी)</p>
              <p>Registered Unrecognised Political Party (distinct from VBA)</p>
            </div>
          </div>

          {/* Column 2: Focused 8-Link Portal Directory */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-extrabold text-[#0A1B42] tracking-wider uppercase font-display">
              {currentLang === 'mr' ? 'मुख्य विभाग' : currentLang === 'hi' ? 'प्रमुख अनुभाग' : 'Key Sections'}
            </h4>
            <ul className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-y-1.5 gap-x-4 text-[13px] font-semibold text-[#334155]">
              {navColumns.map((item) => (
                <li key={item.route}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.route, item.subTab)}
                    className="w-full hover:text-[#073997] transition-colors cursor-pointer text-left py-2 min-h-[44px] flex items-center font-marathi"
                  >
                    {t(item.label, currentLang)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Authoritative Public Portals (Collapsible on Mobile, Always Open on Tablet/Desktop) */}
          <div className="lg:col-span-3">
            <ExpandableDisclosure
              mobileOnly
              title={
                currentLang === 'mr'
                  ? 'अधिकृत शासकीय संदर्भ'
                  : currentLang === 'hi'
                  ? 'आधिकारिक सरकारी पोर्टल'
                  : 'Official Government Portals'
              }
              badge={`${officialPortals.length}`}
              className="md:border-0 md:bg-transparent md:shadow-none md:rounded-none"
              contentClassName="px-4 py-2 md:p-0"
              testId="footer-official-portals-disclosure"
            >
              <div className="space-y-2.5">
                <h4 className="hidden md:block text-xs font-extrabold text-[#0A1B42] tracking-wider uppercase font-display">
                  {currentLang === 'mr' ? 'अधिकृत शासकीय संदर्भ' : currentLang === 'hi' ? 'आधिकारिक पोर्टल' : 'Official Portals'}
                </h4>
                <ul className="space-y-1 text-[13px] font-medium text-[#334155]">
                  {officialPortals.map((p) => (
                    <li key={p.url}>
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 hover:text-[#073997] transition-colors py-2 min-h-[44px]"
                      >
                        <span>{p.label}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </ExpandableDisclosure>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#526075]">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} Bahujan Vikas Aaghadi — Vasai–Virar–Palghar Public Portal
          </p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#FFF033] border border-[#0A1B42]/20 text-[13px] font-bold text-[#0A1B42] cursor-pointer transition-colors min-h-[46px]"
          >
            <span>{currentLang === 'mr' ? 'वर जा' : currentLang === 'hi' ? 'शीर्ष पर जाएँ' : 'Back to top'}</span>
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
};
