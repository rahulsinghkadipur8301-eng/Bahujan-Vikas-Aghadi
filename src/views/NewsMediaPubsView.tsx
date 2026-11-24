import React, { useMemo, useState } from 'react';
import { ExternalLink, Film, Image as ImageIcon, Search, X } from 'lucide-react';
import { EditorialPlate } from '../components/common/EditorialPlate';
import { PublicationPreviewCard } from '../components/common/PublicationPreviewCard';
import { BvaVideoGallery } from '../components/media/BvaVideoGallery';
import { SectionHeader } from '../components/common/SectionHeader';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';
import { Lang, MediaItemRecord, RouteId, t } from '../data/dossier/types';
import { MEDIA_ITEMS, NEWS_ARTICLES, PUBLICATIONS } from '../data/dossier/newsMediaLocalities';
import { filterDossierMedia, filterDossierNews } from '../utils/dossierRules';

interface NewsMediaPubsViewProps {
  currentLang: Lang;
  mode: 'news' | 'media' | 'publications';
  onNavigate: (route: RouteId) => void;
}

export const NewsMediaPubsView: React.FC<NewsMediaPubsViewProps> = ({
  currentLang,
  mode,
  onNavigate
}) => {
  const [newsCategory, setNewsCategory] = useState<string>('all');
  const [newsYear, setNewsYear] = useState<number | 'all'>('all');
  const [newsQuery, setNewsQuery] = useState<string>('');

  const [mediaCategory, setMediaCategory] = useState<string>('all');
  const [lightboxItem, setLightboxItem] = useState<MediaItemRecord | null>(null);

  const filteredNews = useMemo(
    () =>
      filterDossierNews(NEWS_ARTICLES, {
        category: newsCategory,
        year: newsYear,
        query: newsQuery
      }),
    [newsCategory, newsYear, newsQuery]
  );

  const filteredMedia = useMemo(
    () =>
      filterDossierMedia(MEDIA_ITEMS, {
        category: mediaCategory
      }),
    [mediaCategory]
  );

  return (
    <div className="w-full bg-white">
      {/* Header (Zero Blue Background — Light Canvas + Centered Animated Title) */}
      <section className="relative overflow-hidden bg-[#FAF9F5] text-[#0A1B42] bva-section border-b border-slate-200/80">
        <AmbientMotionBackdrop variant="warm" />
        <div className="bva-container relative z-10">
          <SectionHeader
            as="h1"
            eyebrow={
              currentLang === 'mr' ? 'बातम्या, माध्यम संग्रह व प्रकाशने' : 'NEWSROOM · MEDIA · PUBLICATIONS'
            }
            title={
              mode === 'news'
                ? currentLang === 'mr'
                  ? 'बातम्या व प्रमाणित वृत्तसंकेत'
                  : 'News & Verified Press Coverage'
                : mode === 'media'
                ? currentLang === 'mr'
                  ? 'छायाचित्रे व अधिकृत व्हिडिओ संदर्भ'
                  : 'Photo Archive & Video References'
                : currentLang === 'mr'
                ? 'अधिकृत प्रकाशने, PDF व शासकीय दस्तऐवज'
                : 'Publications & Official Reference Documents'
            }
            className="!pb-0"
          >
            {/* Mode Switcher */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(
                [
                  { id: 'news', label: { mr: 'बातम्या', en: 'News & Press', hi: 'समाचार' } },
                  { id: 'media', label: { mr: 'छायाचित्रे व व्हिडिओ', en: 'Media Gallery', hi: 'मीडिया गैलरी' } },
                  { id: 'publications', label: { mr: 'प्रकाशने व PDF', en: 'Publications', hi: 'प्रकाशन व PDF' } }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onNavigate(tab.id)}
                  className={`px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-extrabold cursor-pointer transition-colors border ${
                    mode === tab.id
                      ? 'bg-[#FFF033] text-[#0A1B42] border-[#0A1B42]'
                      : 'bg-white text-[#0A1B42] border-slate-200 hover:border-[#0A1B42]/40'
                  }`}
                >
                  {t(tab.label, currentLang)}
                </button>
              ))}
            </div>
          </SectionHeader>
        </div>
      </section>

      {/* NEWSROOM MODE */}
      {mode === 'news' && (
        <section className="py-12 lg:py-16">
          <div className="bva-container space-y-8">
            {/* Local Archive Filter Bar (inside Newsroom page only) */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'All Topics' },
                  { id: 'elections', label: 'Elections' },
                  { id: 'development', label: 'Development' },
                  { id: 'civic-accountability', label: 'Civic Inquiry' },
                  { id: 'culture-sports', label: 'Culture & Sports' },
                  { id: 'employment-history', label: '2013 History' }
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setNewsCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      newsCategory === cat.id
                        ? 'bg-[#073997] text-[#FFEB00]'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter news by year"
                  value={newsYear}
                  onChange={(e) =>
                    setNewsYear(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
                >
                  <option value="all">All Years</option>
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                  <option value="2023">2023</option>
                  <option value="2018">2018</option>
                  <option value="2013">2013</option>
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={newsQuery}
                    onChange={(e) => setNewsQuery(e.target.value)}
                    placeholder={
                      currentLang === 'mr' ? 'वृत्तसंग्रहात शोधा...' : 'Filter archive...'
                    }
                    className="pl-8 pr-3 py-2 rounded-lg border border-slate-300 text-xs w-52 focus:outline-none focus:border-[#073997]"
                  />
                </div>
              </div>
            </div>

            {filteredNews.length === 0 ? (
              <p className="p-10 text-center rounded-2xl border border-slate-200 bg-[#F5F7FC] text-sm text-slate-600">
                No matching news entries found.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredNews.map((article) => (
                  <article
                    key={article.id}
                    className="rounded-2xl border border-slate-200 overflow-hidden bg-white flex flex-col justify-between"
                  >
                    <div>
                      {article.imageSrc ? (
                        <div className="h-44 overflow-hidden bg-slate-100">
                          <img
                            src={article.imageSrc}
                            alt={t(article.imageAttribution, currentLang)}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      ) : (
                        <EditorialPlate
                          eyebrow={`${article.publisher} · ${article.publicationDate}`}
                          title={t(article.title, currentLang)}
                          meta={t(article.imageAttribution, currentLang)}
                          variant={article.sourceType === 'official-record' ? 'gold' : 'navy'}
                          icon="document"
                          className="h-40"
                        />
                      )}
                      <div className="p-5 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                          <span className="font-bold text-[#073997] uppercase">
                            {article.sourceType === 'official-record'
                              ? 'Official Record'
                              : 'Press Report'}
                          </span>
                          <span>{article.publicationDate}</span>
                        </div>
                        <h2 className="text-lg font-black text-[#10285D] font-marathi leading-snug">
                          {t(article.title, currentLang)}
                        </h2>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {t(article.summary, currentLang)}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between bg-[#F5F7FC]">
                      <span className="text-[11px] font-bold text-slate-700 truncate">
                        {article.publisher}
                      </span>
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-[#073997] hover:underline shrink-0"
                      >
                        <span>Source</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* MEDIA GALLERY MODE */}
      {mode === 'media' && (
        <>
          <BvaVideoGallery currentLang={currentLang} variant="media-page" />
          <section className="py-12 lg:py-16">
            <div className="bva-container space-y-8">
            <div className="flex flex-wrap gap-2 pb-4 border-b border-slate-200">
              {[
                { id: 'all', label: 'All Media' },
                { id: 'leadership', label: 'Leadership' },
                { id: 'community', label: 'Community' },
                { id: 'infrastructure', label: 'Infrastructure' },
                { id: 'culture', label: 'Culture' },
                { id: 'archive', label: 'Official References' }
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setMediaCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    mediaCategory === cat.id
                      ? 'bg-[#073997] text-[#FFEB00]'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMedia.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 overflow-hidden bg-white flex flex-col justify-between"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    className="text-left group cursor-pointer focus:outline-none"
                  >
                    <div className="h-52 bg-[#F5F7FC] overflow-hidden relative flex items-center justify-center">
                      {item.src ? (
                        <img
                          src={item.src}
                          alt={t(item.title, currentLang)}
                          className={`w-full h-full ${
                            item.category === 'leadership' ? 'object-contain p-3' : 'object-cover'
                          } group-hover:scale-103 transition-transform duration-300`}
                          loading="lazy"
                        />
                      ) : (
                        <EditorialPlate
                          eyebrow={`${item.year} · ${item.person}`}
                          title={t(item.event, currentLang)}
                          meta={t(item.location, currentLang)}
                          variant="navy"
                          icon={item.type === 'video-reference' ? 'landmark' : 'document'}
                          className="h-52"
                        />
                      )}
                      <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-[#10285D] text-[#FFEB00] text-[10px] font-mono font-bold uppercase inline-flex items-center gap-1 z-20">
                        {item.type === 'video-reference' ? (
                          <Film className="w-3 h-3" />
                        ) : (
                          <ImageIcon className="w-3 h-3" />
                        )}
                        <span>{item.year}</span>
                      </span>
                    </div>
                    <div className="p-5 space-y-1.5">
                      <p className="text-[11px] font-mono text-[#073997] font-bold">
                        {item.person} · {t(item.location, currentLang)}
                      </p>
                      <h2 className="text-base font-black text-[#10285D] font-marathi">
                        {t(item.title, currentLang)}
                      </h2>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {t(item.caption, currentLang)}
                      </p>
                    </div>
                  </button>

                  <div className="px-5 py-3 border-t border-slate-100 bg-[#F5F7FC] text-[11px] text-slate-600 flex items-center justify-between gap-2">
                    <span className="truncate">{t(item.credit, currentLang)}</span>
                    {item.externalVideoUrl && (
                      <a
                        href={item.externalVideoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#073997] font-bold inline-flex items-center gap-1 shrink-0 hover:underline"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </div>
          </section>
        </>
      )}

      {/* PUBLICATIONS MODE */}
      {mode === 'publications' && (
        <section className="py-12 lg:py-16 bg-[#F7F8FC]">
          <div className="bva-container grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PUBLICATIONS.map((pub) => (
              <PublicationPreviewCard
                key={pub.id}
                publication={pub}
                currentLang={currentLang}
              />
            ))}
          </div>
        </section>
      )}

      {/* Photo Lightbox Modal */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-[#0A1633]/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <p className="text-xs font-mono font-bold text-[#073997]">
                {lightboxItem.year} · {lightboxItem.person}
              </p>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                aria-label="Close lightbox"
              >
                <X className="w-5 h-5 text-slate-700" />
              </button>
            </div>
            <div className="bg-[#F5F7FC] max-h-[60vh] flex items-center justify-center p-4">
              {lightboxItem.src ? (
                <img
                  src={lightboxItem.src}
                  alt={t(lightboxItem.title, currentLang)}
                  className="max-h-[52vh] w-auto object-contain"
                />
              ) : (
                <EditorialPlate
                  eyebrow={`${lightboxItem.year} · ${lightboxItem.person}`}
                  title={t(lightboxItem.title, currentLang)}
                  meta={t(lightboxItem.location, currentLang)}
                  variant="navy"
                  icon="landmark"
                  className="h-56 rounded-xl"
                />
              )}
            </div>
            <div className="p-5 space-y-2">
              <h3 className="text-lg font-black text-[#10285D] font-marathi">
                {t(lightboxItem.title, currentLang)}
              </h3>
              <p className="text-sm text-slate-700">{t(lightboxItem.caption, currentLang)}</p>
              <p className="text-xs font-mono text-slate-500 pt-1">
                Credit / Clearance: {t(lightboxItem.credit, currentLang)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
