import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, ExternalLink, Info } from 'lucide-react';
import { ContentStatus, Lang, ProjectStatus, t } from '../../data/dossier/types';
import { getSourcesByIds } from '../../data/dossier/sourceRegistry';

const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { text: { mr: string; en: string; hi: string }; tone: string }
> = {
  announced: {
    text: { mr: 'घोषित (ANNOUNCED)', en: 'ANNOUNCED', hi: 'घोषित (ANNOUNCED)' },
    tone: 'text-[#073997] border-[#073997]/30 bg-[#F5F7FC]'
  },
  proposed: {
    text: { mr: 'प्रस्तावित (PROPOSED)', en: 'PROPOSED', hi: 'प्रस्तावित (PROPOSED)' },
    tone: 'text-amber-900 border-amber-300 bg-amber-50'
  },
  approved: {
    text: { mr: 'मंजूर (APPROVED)', en: 'APPROVED', hi: 'स्वीकृत (APPROVED)' },
    tone: 'text-indigo-900 border-indigo-300 bg-indigo-50'
  },
  'under-construction': {
    text: {
      mr: 'प्रगतीपथावर (UNDER CONSTRUCTION)',
      en: 'UNDER CONSTRUCTION',
      hi: 'निर्माणाधीन (UNDER CONSTRUCTION)'
    },
    tone: 'text-sky-900 border-sky-300 bg-sky-50'
  },
  completed: {
    text: { mr: 'पूर्ण (COMPLETED)', en: 'COMPLETED', hi: 'पूर्ण (COMPLETED)' },
    tone: 'text-emerald-900 border-emerald-300 bg-emerald-50'
  },
  unknown: {
    text: {
      mr: 'पडताळणी अपेक्षित (NEEDS VERIFICATION)',
      en: 'UNKNOWN / NEEDS VERIFICATION',
      hi: 'सत्यापन अपेक्षित (NEEDS VERIFICATION)'
    },
    tone: 'text-slate-700 border-slate-300 bg-slate-100'
  }
};

const CONTENT_STATUS_LABEL: Record<ContentStatus, { mr: string; en: string; hi: string }> = {
  verified: {
    mr: 'स्वतंत्रपणे प्रमाणित',
    en: 'Independently Verified',
    hi: 'स्वतंत्र रूप से सत्यापित'
  },
  attributed: {
    mr: 'अधिकृत पक्ष/चरित्र नोंदीनुसार',
    en: 'Attributed to Party / Leader Account',
    hi: 'आधिकारिक दल / जीवनी अभिलेख के अनुसार'
  },
  disputed: {
    mr: 'स्रोत ताळमेळ आवश्यक',
    en: 'Reconciliation Noted',
    hi: 'स्रोत मिलान नोट किया गया'
  },
  unverified: {
    mr: 'अधिकृत पुष्टी प्रलंबित',
    en: 'Official Confirmation Pending',
    hi: 'आधिकारिक पुष्टि प्रतीक्षित'
  },
  draft: {
    mr: 'संकल्पना मसुदा',
    en: 'Editorial Concept Draft',
    hi: 'अवधारणा प्रारूप'
  }
};

export const ProjectStatusTag: React.FC<{ status: ProjectStatus; lang: Lang }> = ({ status, lang }) => {
  const cfg = PROJECT_STATUS_META[status];
  return (
    <span
      className={`inline-block px-2.5 py-0.5 text-[11px] font-mono font-bold tracking-wider uppercase border rounded-sm whitespace-nowrap ${cfg.tone}`}
    >
      {cfg.text[lang]}
    </span>
  );
};

export const EditorialAttributionLine: React.FC<{
  status: ContentStatus;
  lang: Lang;
  extra?: string;
}> = ({ status, lang, extra }) => {
  const labelObj = CONTENT_STATUS_LABEL[status] ?? CONTENT_STATUS_LABEL.attributed;
  return (
    <p className="text-[11px] font-mono uppercase tracking-wider text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
      <span className="font-bold text-[#073997]">{labelObj[lang]}</span>
      {extra && (
        <>
          <span aria-hidden="true">·</span>
          <span>{extra}</span>
        </>
      )}
    </p>
  );
};

export const SourcesDrawer: React.FC<{
  sourceIds: string[];
  lang: Lang;
  defaultOpen?: boolean;
}> = ({ sourceIds, lang, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  const sources = getSourcesByIds(sourceIds);
  if (sources.length === 0) return null;

  return (
    <div className="border-t border-slate-200 pt-3 mt-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between text-left text-xs font-bold text-[#073997] hover:text-[#10285D] transition-colors cursor-pointer py-1"
      >
        <span className="inline-flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5 shrink-0 text-[#B59238]" />
          <span>
            {lang === 'mr'
              ? `संदर्भ व अधिकृत स्रोत (${sources.length})`
              : lang === 'hi'
              ? `संदर्भ एवं आधिकारिक स्रोत (${sources.length})`
              : `Sources & References (${sources.length})`}
          </span>
        </span>
        {open ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
      </button>

      {open && (
        <ul className="mt-2.5 space-y-2 text-xs bg-[#F5F7FC] border border-slate-200 rounded-xl p-3.5">
          {sources.map((src) => (
            <li
              key={src.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/80 last:border-0 last:pb-0"
            >
              <div>
                <p className="font-bold text-slate-900">{t(src.label, lang)}</p>
                <p className="text-[11px] text-slate-600 font-mono">
                  {src.publisher}
                  {src.publicationDate ? ` · ${src.publicationDate}` : ''}
                </p>
              </div>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#073997] hover:underline shrink-0"
              >
                <span>{lang === 'mr' ? 'अधिकृत दुवा' : lang === 'hi' ? 'स्रोत खोलें' : 'Open Source'}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export const CautionNoteBox: React.FC<{ text: string; title?: string }> = ({ text, title }) => (
  <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-slate-800 leading-relaxed flex items-start gap-2.5">
    <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
    <div>
      {title && <p className="font-bold text-amber-950 mb-0.5">{title}</p>}
      <p>{text}</p>
    </div>
  </div>
);
