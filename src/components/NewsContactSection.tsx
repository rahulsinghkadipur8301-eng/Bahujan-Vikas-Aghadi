import React, { useState } from 'react';
import { NEWS_DATA, type NewsArticle } from '../data/bvaData';
import { LOCAL_INFO_DIRECTORY } from '../data/archiveData';
import { formatBvaDate } from '../utils/testableRules';
import { type LangCode, UI_COPY, tText } from '../data/localization';
import {
  Calendar,
  ArrowRight,
  X,
  MapPin,
  Clock,
  CheckCircle2,
  FileText,
  ExternalLink,
  ShieldCheck,
  Navigation,
} from 'lucide-react';

interface NewsContactSectionProps {
  currentLang: LangCode;
  onNavigateRoute?: (path: string) => void;
  cmsNewsItems?: {
    id: number;
    titleEn: string;
    titleMr: string;
    titleHi: string;
    summaryEn: string;
    summaryMr: string;
    summaryHi: string;
    eventDate: string;
    category: string;
    sourceTitle: string;
    sourceUrl: string;
    isSampleStaging: boolean;
  }[];
}

/**
 * Passive Newsroom Preview & Secretariat Directory
 * Strictly excludes complaint forms, grievance submissions, public comments, or polls.
 */
export const NewsContactSection: React.FC<NewsContactSectionProps> = ({
  currentLang,
  onNavigateRoute,
  cmsNewsItems = [],
}) => {
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const recentArticles = NEWS_DATA.slice(0, 3);

  return (
    <section id="contact" className="relative w-full bg-white py-16 lg:py-20 border-b border-slate-200 scroll-mt-20">
      <div id="news" className="sr-only" />
      <div className="bva-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 lg:mb-10 pb-4 border-b border-slate-200 gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#073997] uppercase tracking-widest mb-1.5">
              <span className="w-2 h-2 rounded-full bg-[#FFEB00] ring-2 ring-[#073997]" />
              <span>
                {currentLang === 'mr'
                  ? 'वृत्त अभिलेखागार व स्थानिक माहिती केंद्र'
                  : currentLang === 'hi'
                  ? 'समाचार संग्रह व स्थानीय सूचना केंद्र'
                  : 'NEWS ARCHIVE & LOCAL INFORMATION HUB'}
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-[40px] font-black text-[#17243D] tracking-tight font-marathi">
              {currentLang === 'mr'
                ? 'अधिकृत निवेदने, विधीमंडळ संदर्भ व जनसंपर्क कार्यालये'
                : currentLang === 'hi'
                ? 'आधिकारिक वक्तव्य, विधायी अभिलेख एवं कार्यालय निर्देशिका'
                : 'Verified Newsroom & Public Secretariat Directory'}
            </h2>
          </div>

          {onNavigateRoute && (
            <button
              type="button"
              onClick={() => onNavigateRoute('/news')}
              className="px-4 py-2.5 rounded-xl bg-[#073997] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#10285D] transition-colors cursor-pointer shrink-0 self-start"
            >
              <span>
                {currentLang === 'mr'
                  ? 'संपूर्ण वृत्त संग्रह पहा'
                  : currentLang === 'hi'
                  ? 'पूर्ण समाचार संग्रह देखें'
                  : 'Open Full Newsroom'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#FFEB00]" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT (6 cols): Verified News Summaries + Live CMS Published News */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-base font-bold text-[#17243D] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#073997]" />
                <span>
                  {currentLang === 'mr'
                    ? 'अधिकृत नोंदी व विधीमंडळ वृत्त'
                    : currentLang === 'hi'
                    ? 'अधिकृत प्रेस व विधायी समाचार'
                    : 'Press Summaries & Assembly Records'}
                </span>
              </h3>
              <span className="text-[10px] font-mono font-bold text-[#073997] uppercase">
                {recentArticles.length + cmsNewsItems.length} Records
              </span>
            </div>

            {cmsNewsItems.map((cms) => (
              <div
                key={`cms-news-${cms.id}`}
                className="bg-[#F5F7FC] rounded-xl border border-[#D7B45B] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-[#073997] text-[#FFEB00] font-bold uppercase">
                    {cms.isSampleStaging ? 'CMS PUBLISHED (STAGING)' : 'CMS PUBLISHED'}
                  </span>
                  <span className="text-[#5F6D83]">{formatBvaDate(cms.eventDate, currentLang)}</span>
                </div>
                <h4 className="text-sm font-bold text-[#17243D]">
                  {currentLang === 'mr' ? cms.titleMr : currentLang === 'hi' ? cms.titleHi : cms.titleEn}
                </h4>
                <p className="text-xs text-[#5F6D83]">
                  {currentLang === 'mr' ? cms.summaryMr : currentLang === 'hi' ? cms.summaryHi : cms.summaryEn}
                </p>
                <p className="text-[10px] font-mono text-[#073997]">Source: {cms.sourceTitle}</p>
              </div>
            ))}

            {recentArticles.map((article) => (
              <div
                key={article.id}
                onClick={() => setSelectedArticle(article)}
                className="bg-white rounded-xl border border-slate-200 hover:border-[#073997] p-4 shadow-2xs hover:shadow-md transition-all duration-300 cursor-pointer group"
              >
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase text-[#073997] bg-[#F5F7FC] px-2 py-0.5 rounded">
                    {article.category}
                  </span>
                  <span className="flex items-center gap-1 font-mono text-[11px] text-[#5F6D83]">
                    <Calendar className="w-3 h-3" />
                    {formatBvaDate(article.date, currentLang)}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-[#17243D] group-hover:text-[#073997] transition-colors leading-snug">
                  {currentLang === 'mr' ? article.titleMr : article.titleEn}
                </h4>
                <p className="mt-1 text-xs text-[#5F6D83] line-clamp-2 leading-relaxed">
                  {currentLang === 'mr' ? article.summaryMr : article.summaryEn}
                </p>
                <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-[#073997]">
                  <span>{article.source}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            ))}
          </div>

          {/* RIGHT (6 cols): Passive Local Information & Secretariat Directory (NO Form Submission) */}
          <div className="lg:col-span-6 space-y-5">
            <div className="p-6 rounded-2xl bg-[#10285D] text-white space-y-4 shadow-lg border border-[#073997]">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold text-[#FFEB00] uppercase tracking-wider">
                  CENTRAL SECRETARIAT · WALK-IN DIRECTORY
                </span>
                <span className="text-[10px] text-blue-200 font-mono">Virar East</span>
              </div>

              <h3 className="text-lg font-black text-white leading-snug">
                {currentLang === 'mr'
                  ? 'बहुजन विकास आघाडी मध्यवर्ती कार्यालय, विरार'
                  : currentLang === 'hi'
                  ? 'बहुजन विकास आघाडी केंद्रीय सचिवालय, विरार'
                  : 'Bahujan Vikas Aaghadi Central Secretariat'}
              </h3>

              <div className="space-y-2.5 text-xs text-blue-100">
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#FFEB00] shrink-0 mt-0.5" />
                  <span>Viva College Road, Near Virar Railway Station (East), Palghar District, Maharashtra 401305</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#FFEB00] shrink-0" />
                  <span>Mon–Sat · 9:00 AM – 1:30 PM (Direct Walk-in Information Desk)</span>
                </p>
              </div>

              <a
                href="https://www.google.com/maps/search/?api=1&query=Viva+College+Road+Virar+East+401305"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFEB00] hover:bg-yellow-300 text-[#10285D] text-xs font-black transition-colors"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{tText(UI_COPY.map.directions, currentLang)}</span>
              </a>
            </div>

            {/* Verified Civic & Government Portals (Passive Links Only) */}
            <div className="p-5 rounded-2xl bg-[#F5F7FC] border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#073997] uppercase tracking-wider">
                  {currentLang === 'mr'
                    ? 'अधिकृत शासकीय व नागरी सेवा दुवे'
                    : currentLang === 'hi'
                    ? 'आधिकारिक सरकारी एवं नागरिक सेवा लिंक'
                    : 'Verified Municipal, Rail & District Portals'}
                </h4>
                {onNavigateRoute && (
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('/local-info')}
                    className="text-xs font-bold text-[#073997] underline cursor-pointer"
                  >
                    {currentLang === 'mr' ? 'सर्व पहा' : 'View All'}
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {LOCAL_INFO_DIRECTORY.slice(0, 3).map((entry) => (
                  <a
                    key={entry.id}
                    href={entry.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-xl bg-white border border-slate-200 hover:border-[#073997] flex items-center justify-between gap-3 transition-colors group"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#17243D] group-hover:text-[#073997]">
                        {currentLang === 'mr' ? entry.titleMr : currentLang === 'hi' ? entry.titleHi : entry.titleEn}
                      </p>
                      <p className="text-[11px] text-[#5F6D83]">{entry.hoursOrRef}</p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-[#073997] shrink-0" />
                  </a>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-start gap-2 text-[11px] text-[#5F6D83]">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{tText(UI_COPY.passiveNotice, currentLang)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Read Summary Modal */}
        {selectedArticle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 border border-slate-200 shadow-2xl relative max-h-[90vh] overflow-y-auto">
              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 cursor-pointer"
                aria-label="Close summary"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <span className="px-2.5 py-0.5 rounded bg-[#F5F7FC] text-[#073997] border border-blue-200 text-xs font-mono font-bold uppercase">
                  {selectedArticle.category}
                </span>
                <span className="text-xs font-mono text-[#5F6D83] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatBvaDate(selectedArticle.date, currentLang)}
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl font-black text-[#17243D] mb-4 leading-snug">
                {currentLang === 'mr' ? selectedArticle.titleMr : selectedArticle.titleEn}
              </h3>

              <p className="text-sm text-[#17243D] leading-relaxed">
                {currentLang === 'mr' ? selectedArticle.contentMr : selectedArticle.contentEn}
              </p>

              <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="font-mono text-[#5F6D83]">
                  Source: {selectedArticle.source} ({selectedArticle.documentRef || 'Public Record'})
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(null)}
                  className="px-4 py-2 rounded-xl bg-[#073997] text-white font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
