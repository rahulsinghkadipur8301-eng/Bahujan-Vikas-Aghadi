import React from 'react';
import { ArrowUpRight, BookOpenCheck, Building2, Droplets, FileText, Landmark, Scale } from 'lucide-react';
import { Lang, PublicationRecord, t } from '../../data/dossier/types';

interface PublicationPreviewCardProps {
  publication: PublicationRecord;
  currentLang: Lang;
  compact?: boolean;
}

interface DocTheme {
  accent: string;
  surface: string;
  headerBg: string;
  code: string;
  keyDataPoints: string[];
  icon: 'eci' | 'mmrda' | 'pwd' | 'sports' | 'prs' | 'sec';
}

function getDocumentTheme(id: string): DocTheme {
  switch (id) {
    case 'pub-eci-2023-24':
      return {
        accent: '#073997',
        surface: '#FBF9F2',
        headerBg: '#10285D',
        code: 'CEO-MH / ECI-AC-2023-24',
        keyDataPoints: ['Reg. Date: 6 Mar 2007', 'Registered Unrecognised Party', 'Virar West Filing'],
        icon: 'eci'
      };
    case 'pub-mmrda-surya':
      return {
        accent: '#0369A1',
        surface: '#F4F9FC',
        headerBg: '#0C3B5E',
        code: 'MMRDA / SURYA-403-MLD',
        keyDataPoints: ['403 MLD Total Capacity', '170 MLD VVCMC · 218 MLD MBMC', 'Phase I: 15 Nov 2023'],
        icon: 'mmrda'
      };
    case 'pub-vvcmc-pwd':
      return {
        accent: '#9A6E1D',
        surface: '#FDFBF5',
        headerBg: '#1E293B',
        code: 'VVCMC / PWD-CIVIC-ASSETS',
        keyDataPoints: ['CC Roads & Bridges', 'Municipal Hospitals & Lakes', 'e-Tendering Records'],
        icon: 'pwd'
      };
    case 'pub-vvcmc-sports':
      return {
        accent: '#047857',
        surface: '#F3FAF7',
        headerBg: '#0D3B2E',
        code: 'VVCMC / SPORTS-DEPT',
        keyDataPoints: ['12 Listed Grounds (8 + 4 WIP)', '₹5K – ₹40L Athlete Awards', 'Municipal Sports Portal'],
        icon: 'sports'
      };
    case 'pub-prs-rajesh-patil':
      return {
        accent: '#4338CA',
        surface: '#F7F7FD',
        headerBg: '#1E1B4B',
        code: 'PRS-INDIA / MLATRACK-131',
        keyDataPoints: ['82.6% Session Attendance', '243 Legislative Questions', '131-Boisar · 2019–2024'],
        icon: 'prs'
      };
    case 'pub-sec-ceo-portals':
    default:
      return {
        accent: '#7C2D12',
        surface: '#FBF7F4',
        headerBg: '#27203A',
        code: 'SEC-MH / CEO-PORTAL',
        keyDataPoints: ['Form-20 Assembly Returns', 'VVCMC 2015 & 2026 Tallies', 'Statutory Gazette Archive'],
        icon: 'sec'
      };
  }
}

const DocIcon: React.FC<{ kind: DocTheme['icon'] }> = ({ kind }) => {
  switch (kind) {
    case 'mmrda':
      return <Droplets className="w-4 h-4 text-[#FFEB00]" />;
    case 'pwd':
      return <Building2 className="w-4 h-4 text-[#FFEB00]" />;
    case 'prs':
      return <BookOpenCheck className="w-4 h-4 text-[#FFEB00]" />;
    case 'sec':
      return <Scale className="w-4 h-4 text-[#FFEB00]" />;
    case 'eci':
    case 'sports':
    default:
      return <Landmark className="w-4 h-4 text-[#FFEB00]" />;
  }
};

/**
 * Authentic archival document facsimile cover card for official statutory publications.
 * Zero fabricated official seals or signatures — presents structured factual headers,
 * document class, issuing agency, verified excerpt points, and direct source link.
 */
export const PublicationPreviewCard: React.FC<PublicationPreviewCardProps> = ({
  publication,
  currentLang,
  compact = false
}) => {
  const theme = getDocumentTheme(publication.id);

  return (
    <a
      href={publication.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative rounded-2xl border border-slate-200/90 bg-white overflow-hidden flex flex-col justify-between transition-all duration-300 hover:border-[#073997] hover:shadow-[0_16px_38px_rgba(16,40,93,0.12)] hover:-translate-y-1.5 focus-visible:outline-2 focus-visible:outline-[#073997]"
    >
      {/* Archival Document Cover Facsimile Top */}
      <div
        className="relative p-4 sm:p-5 border-b border-slate-200/80 overflow-hidden"
        style={{ backgroundColor: theme.surface }}
      >
        {/* Subtle Paper Ruled Lines */}
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'repeating-linear-gradient(180deg, transparent, transparent 22px, rgba(16,40,93,0.06) 22px, rgba(16,40,93,0.06) 23px)'
          }}
        />

        {/* Mini Document Sheet Preview (3D Paper Lift on Hover) */}
        <div className="relative z-10 rounded-xl bg-white border border-slate-200/95 shadow-sm group-hover:shadow-md group-hover:-translate-y-0.5 transition-all duration-300 overflow-hidden">
          <div
            className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-white"
            style={{ backgroundColor: theme.headerBg }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <DocIcon kind={theme.icon} />
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider truncate">
                {theme.code}
              </span>
            </div>
            <span className="text-[9px] font-mono font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-white/15 text-[#FFEB00] shrink-0">
              {publication.fileType}
            </span>
          </div>

          <div className="p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 border-b border-slate-100 pb-2">
              <span className="font-bold text-slate-700 truncate">{publication.issuingOrg}</span>
              <span className="shrink-0 tabular-nums">{publication.date}</span>
            </div>

            <ul className="space-y-1">
              {theme.keyDataPoints.map((pt, i) => (
                <li
                  key={i}
                  className="text-[11px] font-mono text-slate-700 flex items-center gap-2"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: theme.accent }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Editorial Title, Description & Action */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-500 uppercase tracking-wider">
            <span className="font-bold text-[#073997]">{publication.language}</span>
            <span>{publication.date}</span>
          </div>

          <h4
            className={`${
              compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
            } font-black text-[#10285D] group-hover:text-[#073997] font-marathi leading-snug transition-colors`}
          >
            {t(publication.title, currentLang)}
          </h4>

          <p
            className={`text-xs text-slate-600 leading-relaxed ${
              compact ? 'line-clamp-2' : 'line-clamp-3'
            }`}
          >
            {t(publication.description, currentLang)}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#073997]">
            <FileText className="w-3.5 h-3.5 text-[#B59238]" />
            <span>
              {currentLang === 'mr'
                ? 'अधिकृत दस्तऐवज उघडा'
                : currentLang === 'hi'
                ? 'आधिकारिक दस्तावेज़ खोलें'
                : 'Open Official Document'}
            </span>
          </span>
          <ArrowUpRight className="w-4 h-4 text-[#073997] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
        </div>
      </div>
    </a>
  );
};
