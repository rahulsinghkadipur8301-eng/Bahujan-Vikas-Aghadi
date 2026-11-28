import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Info,
  List,
  Map as MapIcon,
  MapPin,
  Navigation,
  Phone,
  Search,
  ShieldCheck,
  SplitSquareHorizontal,
  X
} from 'lucide-react';
import {
  JansamparkOfficeRecord,
  Lang,
  OfficeVerificationStatus,
  OfficeZone,
  t
} from '../data/dossier/types';
import {
  BVA_HEAD_OFFICE,
  JANSAMPARK_OFFICES,
  OFFICE_ZONES
} from '../data/dossier/jansamparkOffices';
import { filterAndSortOffices, OfficeSortMode } from '../utils/dossierRules';
import { GoogleMapSpot, VasaiVirarGoogleMap } from '../components/maps/VasaiVirarGoogleMap';
import { SectionHeader } from '../components/common/SectionHeader';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';

interface JansamparkKaryalayViewProps {
  currentLang: Lang;
}

const VERIFICATION_META: Record<
  OfficeVerificationStatus,
  {
    label: { mr: string; en: string; hi: string };
    desc: { mr: string; en: string; hi: string };
    textClass: string;
    dotColor: string;
    pinColor: string;
  }
> = {
  officially_verified: {
    label: {
      mr: 'अधिकृत प्रमाणित',
      en: 'Officially Verified',
      hi: 'आधिकारिक सत्यापित'
    },
    desc: {
      mr: 'अधिकृत पक्ष संकेतस्थळ किंवा निवडणूक आयोग विवरणपत्रात नमूद पत्ता',
      en: 'Published in official BVA website or ECI statutory filing records',
      hi: 'आधिकारिक बविआ वेबसाइट या निर्वाचन आयोग अभिलेख में दर्ज'
    },
    textClass: 'text-emerald-800',
    dotColor: '#059669',
    pinColor: '#FFEB00'
  },
  publicly_listed: {
    label: {
      mr: 'सार्वजनिकरीत्या नोंदवलेले',
      en: 'Publicly Listed',
      hi: 'सार्वजनिक सूचीबद्ध'
    },
    desc: {
      mr: 'सार्वजनिक स्थानिक निर्देशिका किंवा नकाशा नोंदींमध्ये उपलब्ध पत्ता',
      en: 'Referenced in public local business or map directories',
      hi: 'सार्वजनिक स्थानीय निर्देशिका या मानचित्र प्रविष्टियों में उपलब्ध'
    },
    textClass: 'text-[#073997]',
    dotColor: '#073997',
    pinColor: '#38BDF8'
  },
  verification_required: {
    label: {
      mr: 'पडताळणी आवश्यक',
      en: 'Verification Required',
      hi: 'सत्यापन आवश्यक'
    },
    desc: {
      mr: 'प्रादेशिक प्रभाग संदर्भ — अचूक पत्ता व वेळेची प्रत्यक्ष खात्री आवश्यक',
      en: 'Regional ward reference — confirm exact street address & hours directly',
      hi: 'क्षेत्रीय प्रभाग संदर्भ — सटीक पता एवं समय की पुष्टि आवश्यक'
    },
    textClass: 'text-amber-800',
    dotColor: '#B45309',
    pinColor: '#D7B45B'
  }
};

function StatusLabel({
  status,
  lang
}: {
  status: OfficeVerificationStatus;
  lang: Lang;
}) {
  const meta = VERIFICATION_META[status];
  const Icon =
    status === 'officially_verified'
      ? ShieldCheck
      : status === 'publicly_listed'
      ? Info
      : AlertTriangle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide ${meta.textClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label[lang]}</span>
    </span>
  );
}

/**
 * Live Google Maps Pinpoint Map for BVA Jansampark Karyalay offices
 * Renders BVA Head Office + filtered regional office listings as Google Maps AdvancedMarkers.
 */
const JansamparkRegionalMap: React.FC<{
  lang: Lang;
  offices: JansamparkOfficeRecord[];
  selectedOfficeId: string | null;
  onSelectOffice: (office: JansamparkOfficeRecord) => void;
}> = ({ lang, offices, selectedOfficeId, onSelectOffice }) => {
  const allPins = useMemo(() => [BVA_HEAD_OFFICE, ...offices], [offices]);

  const spots: GoogleMapSpot[] = useMemo(
    () =>
      allPins.map((office) => ({
        id: office.id,
        title: t(office.name, lang),
        subtitle: `${t(office.zoneLabel, lang)} · PIN ${office.pinCode}`,
        description: t(office.address, lang),
        badge: office.isHeadOffice
          ? lang === 'mr'
            ? 'मध्यवर्ती मुख्यालय'
            : 'CENTRAL HEAD OFFICE'
          : VERIFICATION_META[office.verificationStatus].label[lang],
        lat: office.lat,
        lng: office.lng,
        mapsUrl: office.directionsUrl,
        pinVariant: office.isHeadOffice
          ? 'head-office'
          : office.verificationStatus === 'officially_verified'
          ? 'primary'
          : office.verificationStatus === 'publicly_listed'
          ? 'secondary'
          : 'warning'
      })),
    [allPins, lang]
  );

  const handleSelectSpot = (id: string) => {
    const found = allPins.find((o) => o.id === id);
    if (found) {
      onSelectOffice(found);
    }
  };

  return (
    <div className="space-y-3">
      <VasaiVirarGoogleMap
        lang={lang}
        spots={spots}
        selectedId={selectedOfficeId}
        onSelectSpot={handleSelectSpot}
        heightClass="h-[460px] sm:h-[520px]"
        showQuickBar={false}
      />

      {/* Verification Pin Legend (Light Alabaster Bar) */}
      <div className="rounded-xl px-4 py-2.5 bg-[#FAF9F5] border border-slate-200 text-[#0A1B42] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFF033] ring-1 ring-[#0A1B42]" />
            <span>{lang === 'mr' ? 'मुख्य कार्यालय' : 'Head Office'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-[#073997]" />
            <span>{VERIFICATION_META.officially_verified.label[lang]}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1E64D8]" />
            <span>{VERIFICATION_META.publicly_listed.label[lang]}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
            <span>{VERIFICATION_META.verification_required.label[lang]}</span>
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-500">
          {allPins.length} {lang === 'mr' ? 'पिनपॉईंट नोंदी' : 'pinpoints'}
        </span>
      </div>
    </div>
  );
};

export const JansamparkKaryalayView: React.FC<JansamparkKaryalayViewProps> = ({ currentLang }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState<OfficeZone | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<OfficeVerificationStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<OfficeSortMode>('zone');
  const [viewMode, setViewMode] = useState<'split' | 'list' | 'map'>('split');
  const [selectedOffice, setSelectedOffice] = useState<JansamparkOfficeRecord | null>(null);
  const [activeMapOfficeId, setActiveMapOfficeId] = useState<string>(BVA_HEAD_OFFICE.id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const filteredOffices = useMemo(
    () =>
      filterAndSortOffices(JANSAMPARK_OFFICES, {
        query: searchQuery,
        zone: selectedZone,
        verificationStatus: selectedStatus,
        sortBy,
        lang: currentLang
      }),
    [searchQuery, selectedZone, selectedStatus, sortBy, currentLang]
  );

  // Group filtered offices by zone when sortBy === 'zone'
  const groupedOffices = useMemo(() => {
    if (sortBy !== 'zone') {
      return [{ zoneKey: 'sorted', label: null as string | null, items: filteredOffices }];
    }
    const groups: { zoneKey: string; label: string | null; items: JansamparkOfficeRecord[] }[] = [];
    for (const office of filteredOffices) {
      let group = groups.find((g) => g.zoneKey === office.zone);
      if (!group) {
        group = {
          zoneKey: office.zone,
          label: t(office.zoneLabel, currentLang),
          items: []
        };
        groups.push(group);
      }
      group.items.push(office);
    }
    return groups;
  }, [filteredOffices, sortBy, currentLang]);

  // Esc key closes detail drawer / mobile bottom sheet
  useEffect(() => {
    if (!selectedOffice) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedOffice(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOffice]);

  const handleOpenOffice = (office: JansamparkOfficeRecord) => {
    setActiveMapOfficeId(office.id);
    setSelectedOffice(office);
  };

  const handleCopyAddress = async (office: JansamparkOfficeRecord) => {
    const fullText = `${t(office.name, currentLang)} — ${t(office.address, currentLang)}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(office.id);
      setTimeout(() => setCopiedId((prev) => (prev === office.id ? null : prev)), 2000);
    } catch {
      // clipboard blocked in restricted context
    }
  };

  const counts = useMemo(() => {
    const all = [BVA_HEAD_OFFICE, ...JANSAMPARK_OFFICES];
    return {
      total: JANSAMPARK_OFFICES.length,
      officially_verified: all.filter((o) => o.verificationStatus === 'officially_verified').length,
      publicly_listed: all.filter((o) => o.verificationStatus === 'publicly_listed').length,
      verification_required: all.filter((o) => o.verificationStatus === 'verification_required').length
    };
  }, []);

  return (
    <div className="w-full bg-white/55">
      {/* Page Hero Banner (Zero Blue Background — Light Canvas + Centered Animated Title) */}
      <section className="relative overflow-hidden bg-[#FAF9F5] text-[#0A1B42] bva-section border-b border-slate-200/80">
        <AmbientMotionBackdrop variant="warm" />
        <div className="bva-container relative z-10 space-y-6">
          <SectionHeader
            as="h1"
            eyebrow={
              currentLang === 'mr'
                ? 'संघटना निर्देशिका · वसई · विरार · नालासोपारा · पालघर'
                : currentLang === 'hi'
                ? 'संगठन निर्देशिका · वसई · विरार · नालासोपारा · पालघर'
                : 'ORGANISATION DIRECTORY · VASAI · VIRAR · NALASOPARA · PALGHAR'
            }
            title="जनसंपर्क कार्यालय — BVA Jansampark Karyalay"
            summary={
              currentLang === 'mr'
                ? 'बहुजन विकास आघाडीचे मध्यवर्ती मुख्यालय आणि वसई, विरार, नालासोपारा, नायगाव व बोईसर–पालघर पट्ट्यातील १७ संशोधित जनसंपर्क कार्यालयांची भौगोलिक व प्रमाणन-तपशील निर्देशिका.'
                : currentLang === 'hi'
                ? 'बहुजन विकास आघाडी का केंद्रीय मुख्यालय तथा वसई, विरार, नालासोपारा, नायगांव एवं बोईसर–पालघर क्षेत्र के 17 शोधित जनसंपर्क कार्यालयों की भौगोलिक निर्देशिका।'
                : 'Structured regional directory of the Bahujan Vikas Aaghadi Central Head Office and 17 researched Jansampark Karyalay listings across Virar, Nalasopara, Vasai, Naigaon, and Boisar–Palghar with transparent verification states.'
            }
            className="!pb-2"
          />

          {/* Centered Editorial Verification Summary */}
          <div className="pt-4 border-t border-slate-200/90 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-700 tabular-nums">
            <span>
              <strong className="text-[#0A1B42]">1</strong>{' '}
              {currentLang === 'mr' ? 'मध्यवर्ती मुख्य कार्यालय' : currentLang === 'hi' ? 'केंद्रीय मुख्यालय' : 'Central Head Office'}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              <strong className="text-[#0A1B42]">{counts.total}</strong>{' '}
              {currentLang === 'mr' ? 'प्रादेशिक नोंदी' : currentLang === 'hi' ? 'क्षेत्रीय प्रविष्टियां' : 'Researched Regional Listings'}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              {VERIFICATION_META.officially_verified.label[currentLang]}: <strong className="text-[#0A1B42]">{counts.officially_verified}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              {VERIFICATION_META.publicly_listed.label[currentLang]}: <strong className="text-[#0A1B42]">{counts.publicly_listed}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              {VERIFICATION_META.verification_required.label[currentLang]}: <strong className="text-[#0A1B42]">{counts.verification_required}</strong>
            </span>
          </div>
        </div>
      </section>

      {/* Mandatory Visitor Verification Notice (Requirement #20) */}
      <section className="bg-white border-b border-slate-200 py-4">
        <div className="bva-container flex items-start gap-3 text-xs sm:text-sm text-[#17243D]">
          <AlertTriangle className="w-4 h-4 text-[#B59238] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="text-[#0A1B42]">
              {currentLang === 'mr'
                ? 'नागरिकांसाठी महत्त्वाची सूचना: '
                : currentLang === 'hi'
                ? 'आगंतुकों के लिए आवश्यक सूचना: '
                : 'Visitor Confirmation Advisory: '}
            </strong>
            {currentLang === 'mr'
              ? 'या निर्देशिकेत कोणतेही कार्यालय सध्या उघडे, कार्यरत किंवा कर्मचारी उपस्थित असल्याचा दावा केलेला नाही. प्रत्यक्ष भेटीपूर्वी अचूक पत्ता, कार्यालयीन वेळ व उपलब्धतेची खात्री करून घ्यावी. अधिकृत पुष्टीनंतरच दूरध्वनी क्रमांक व वेळा प्रसिद्ध केल्या जातील.'
              : currentLang === 'hi'
              ? 'यह निर्देशिका किसी भी कार्यालय के वर्तमान में खुले या सक्रिय होने का दावा नहीं करती है। कृपया भेंट करने से पूर्व सटीक पता, समय और उपलब्धता की पुष्टि अवश्य कर लें।'
              : 'This independent concept directory does not claim that any listed office is currently active, staffed, or open. Please confirm the exact address, telephone number, and visiting hours directly before travelling.'}
          </p>
        </div>
      </section>

      {/* Prominent Separate Central Head Office Card (Zero Blue Background — Light Ivory-Gold Card) */}
      <section className="bva-section border-b border-slate-200 bg-white">
        <div className="bva-container">
          <div className="rounded-3xl bg-[#FAF9F5] text-[#0A1B42] border-2 border-[#0A1B42]/15 p-6 sm:p-8 lg:p-10 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono">
                  <span className="text-[#8C6A00] font-bold uppercase tracking-widest">
                    {t(BVA_HEAD_OFFICE.officeType, currentLang)}
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-800 font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{VERIFICATION_META.officially_verified.label[currentLang]}</span>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-slate-600 tabular-nums">PIN {BVA_HEAD_OFFICE.pinCode}</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black font-marathi leading-snug text-[#0A1B42]">
                  {t(BVA_HEAD_OFFICE.name, currentLang)}
                </h2>

                <div className="space-y-2 text-sm text-slate-700 leading-relaxed">
                  <p className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#8C6A00] shrink-0 mt-1" aria-hidden="true" />
                    <span>{t(BVA_HEAD_OFFICE.address, currentLang)}</span>
                  </p>
                  {BVA_HEAD_OFFICE.alternateOfficialAddress && (
                    <p className="text-xs text-slate-600 pl-6">
                      {t(BVA_HEAD_OFFICE.alternateOfficialAddress, currentLang)}
                    </p>
                  )}
                </div>

                <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 text-xs text-slate-700">
                  <div className="flex items-start gap-2">
                    <Phone className="w-4 h-4 text-[#0A1B42] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t(BVA_HEAD_OFFICE.phoneNote, currentLang)}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-[#0A1B42] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t(BVA_HEAD_OFFICE.hoursNote, currentLang)}</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4 flex flex-col gap-3 lg:items-end justify-center">
                <a
                  href={BVA_HEAD_OFFICE.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full lg:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FFF033] hover:bg-[#F5E000] text-[#0A1B42] border border-[#0A1B42]/30 text-xs font-extrabold uppercase tracking-wider transition-colors min-h-[46px]"
                >
                  <Navigation className="w-4 h-4" />
                  <span>
                    {currentLang === 'mr'
                      ? 'Google Maps दिशानिर्देश'
                      : currentLang === 'hi'
                      ? 'Google Maps दिशा-निर्देश'
                      : 'Google Maps Directions'}
                  </span>
                </a>

                <button
                  type="button"
                  onClick={() => handleOpenOffice(BVA_HEAD_OFFICE)}
                  className="w-full lg:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-[#0A1B42] border border-[#0A1B42]/25 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer min-h-[46px]"
                >
                  <Building2 className="w-4 h-4 text-[#8C6A00]" />
                  <span>
                    {currentLang === 'mr'
                      ? 'सविस्तर नोंदी व स्रोत पहा'
                      : currentLang === 'hi'
                      ? 'विस्तृत अभिलेख व स्रोत देखें'
                      : 'View Head Office Details'}
                  </span>
                </button>

                {BVA_HEAD_OFFICE.sourceUrl && (
                  <a
                    href={BVA_HEAD_OFFICE.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] text-[#0A1B42] font-semibold hover:underline mt-1"
                  >
                    <span>ECI 2023–24 Statutory Filing PDF</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search, Filters, Sort & View Controls */}
      <section className="py-8 bg-[#F5F7FC] border-b border-slate-200">
        <div className="bva-container space-y-5">
          {/* Row 1: Search Input + Sort + View Mode Toggle */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
            <div className="lg:col-span-6 relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label={
                  currentLang === 'mr'
                    ? 'कार्यालयाचे नाव, परिसर, पत्ता किंवा पिनकोड शोधा'
                    : 'Search by office name, locality, address, or PIN code'
                }
                placeholder={
                  currentLang === 'mr'
                    ? 'नाव, परिसर, पत्ता किंवा पिनकोड (उदा. 401303, नालासोपारा, वसई)...'
                    : currentLang === 'hi'
                    ? 'कार्यालय का नाम, क्षेत्र, पता या पिनकोड खोजें (उदा. 401303)...'
                    : 'Search office name, locality, address, or PIN code (e.g. 401303, Sriprastha)...'
                }
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-white border border-slate-300 text-sm text-[#17243D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997] focus:border-[#073997]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-[#10285D] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="lg:col-span-3 flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-[#073997] shrink-0" aria-hidden="true" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as OfficeSortMode)}
                aria-label="Sort offices"
                className="w-full py-3 px-3 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm font-bold text-[#17243D] focus:outline-none focus:ring-2 focus:ring-[#073997] cursor-pointer"
              >
                <option value="zone">
                  {currentLang === 'mr'
                    ? 'भौगोलिक विभागानुसार'
                    : currentLang === 'hi'
                    ? 'भौगोलिक क्षेत्र के अनुसार'
                    : 'Grouped by Locality Zone'}
                </option>
                <option value="az">
                  {currentLang === 'mr' ? 'नावाने (A → Z)' : 'Alphabetical (A → Z)'}
                </option>
                <option value="za">
                  {currentLang === 'mr' ? 'नावाने (Z → A)' : 'Alphabetical (Z → A)'}
                </option>
              </select>
            </div>

            <div
              className="lg:col-span-3 flex items-center p-1 rounded-xl bg-white border border-slate-300"
              role="group"
              aria-label="Directory View Mode"
            >
              {(
                [
                  { id: 'split', icon: SplitSquareHorizontal, label: { mr: 'एकत्रित', en: 'Split', hi: 'मिश्रित' } },
                  { id: 'list', icon: List, label: { mr: 'यादी', en: 'List', hi: 'सूची' } },
                  { id: 'map', icon: MapIcon, label: { mr: 'नकाशा', en: 'Map', hi: 'मानचित्र' } }
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    aria-pressed={active}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer min-h-[38px] whitespace-nowrap ${
                      active
                        ? 'bg-[#073997] text-[#FFEB00]'
                        : 'text-slate-600 hover:text-[#10285D]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{m.label[currentLang]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Geographic Locality Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {OFFICE_ZONES.map((z) => {
              const active = selectedZone === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedZone(z.id)}
                  aria-pressed={active}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-h-[38px] ${
                    active
                      ? 'bg-[#073997] text-white'
                      : 'bg-white border border-slate-200 text-[#17243D] hover:border-[#073997]'
                  }`}
                >
                  {t(z.label, currentLang)}
                </button>
              );
            })}
          </div>

          {/* Row 3: Verification State Filter + Result Count */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: { mr: 'सर्व प्रमाणन स्थिती', en: 'All Verification States', hi: 'सभी स्थितियां' } },
                  { id: 'officially_verified', label: VERIFICATION_META.officially_verified.label },
                  { id: 'publicly_listed', label: VERIFICATION_META.publicly_listed.label },
                  { id: 'verification_required', label: VERIFICATION_META.verification_required.label }
                ] as const
              ).map((st) => {
                const active = selectedStatus === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStatus(st.id)}
                    aria-pressed={active}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#10285D] text-[#FFEB00]'
                        : 'bg-white border border-slate-200 text-slate-700 hover:border-[#10285D]'
                    }`}
                  >
                    {st.label[currentLang]}
                  </button>
                );
              })}
            </div>

            <p className="text-xs font-mono text-slate-600 tabular-nums">
              {currentLang === 'mr'
                ? `${filteredOffices.length} / ${JANSAMPARK_OFFICES.length} प्रादेशिक कार्यालये दाखवली`
                : currentLang === 'hi'
                ? `${filteredOffices.length} / ${JANSAMPARK_OFFICES.length} क्षेत्रीय कार्यालय प्रदर्शित`
                : `Showing ${filteredOffices.length} of ${JANSAMPARK_OFFICES.length} regional listings`}
            </p>
          </div>
        </div>
      </section>

      {/* Main Directory Workspace: Map + Geographically Grouped Cards */}
      <section className="py-10 lg:py-14 bg-white">
        <div className="bva-container">
          <div
            className={`grid grid-cols-1 gap-8 items-start ${
              viewMode === 'split' ? 'lg:grid-cols-12' : ''
            }`}
          >
            {/* Map Pane (shown in Split and Map modes) */}
            {(viewMode === 'split' || viewMode === 'map') && (
              <div className={viewMode === 'split' ? 'lg:col-span-5 lg:sticky lg:top-[118px]' : 'w-full'}>
                <JansamparkRegionalMap
                  lang={currentLang}
                  offices={filteredOffices}
                  selectedOfficeId={activeMapOfficeId}
                  onSelectOffice={handleOpenOffice}
                />
              </div>
            )}

            {/* List Pane (shown in Split and List modes) */}
            {(viewMode === 'split' || viewMode === 'list') && (
              <div className={viewMode === 'split' ? 'lg:col-span-7 space-y-10' : 'w-full space-y-10'}>
                {filteredOffices.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-[#F5F7FC] p-10 text-center space-y-3">
                    <p className="text-base font-black text-[#10285D] font-marathi">
                      {currentLang === 'mr'
                        ? 'या शोधासाठी कोणतेही कार्यालय आढळले नाही'
                        : currentLang === 'hi'
                        ? 'इस खोज के लिए कोई कार्यालय नहीं मिला'
                        : 'No office listings matched your current filter'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedZone('all');
                        setSelectedStatus('all');
                      }}
                      className="px-4 py-2 rounded-lg bg-[#073997] text-white text-xs font-bold cursor-pointer"
                    >
                      {currentLang === 'mr' ? 'फिल्टर रीसेट करा' : 'Reset Filters'}
                    </button>
                  </div>
                ) : (
                  groupedOffices.map((group) => (
                    <div key={group.zoneKey} className="space-y-4">
                      {group.label && (
                        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                          <h2 className="text-lg font-black text-[#10285D] font-marathi">
                            {group.label}
                          </h2>
                          <span className="text-xs font-mono text-slate-500 tabular-nums">
                            {group.items.length}{' '}
                            {currentLang === 'mr' ? 'नोंदी' : group.items.length === 1 ? 'listing' : 'listings'}
                          </span>
                        </div>
                      )}

                      <div
                        className={`grid grid-cols-1 gap-4 ${
                          viewMode === 'list' ? 'md:grid-cols-2' : ''
                        }`}
                      >
                        {group.items.map((office) => {
                          const isFocused = activeMapOfficeId === office.id;
                          return (
                            <article
                              key={office.id}
                              onMouseEnter={() => setActiveMapOfficeId(office.id)}
                              className={`rounded-2xl border p-5 sm:p-6 bg-white transition-colors flex flex-col justify-between gap-4 ${
                                isFocused
                                  ? 'border-[#073997] bg-[#F8FAFF]'
                                  : 'border-slate-200 hover:border-[#073997]/60'
                              }`}
                            >
                              <div className="space-y-2.5">
                                {/* Quiet Unboxed Metadata Line */}
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <div className="flex items-center gap-2 text-slate-500 font-mono tabular-nums">
                                    <span className="font-bold text-[#073997]">
                                      {t(office.zoneLabel, currentLang)}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span>PIN {office.pinCode}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{office.constituency}</span>
                                  </div>
                                  <StatusLabel status={office.verificationStatus} lang={currentLang} />
                                </div>

                                <h3 className="text-lg font-black text-[#10285D] font-marathi leading-snug">
                                  {t(office.name, currentLang)}
                                </h3>

                                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start gap-2">
                                  <MapPin className="w-4 h-4 text-[#073997] shrink-0 mt-0.5" aria-hidden="true" />
                                  <span>{t(office.address, currentLang)}</span>
                                </p>

                                <p className="text-xs text-slate-500 leading-relaxed">
                                  {t(office.verificationNote, currentLang)}
                                </p>
                              </div>

                              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenOffice(office)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F5F7FC] hover:bg-[#073997] text-[#10285D] hover:text-white text-xs font-extrabold transition-colors cursor-pointer min-h-[38px]"
                                >
                                  <span>
                                    {currentLang === 'mr'
                                      ? 'सविस्तर माहिती'
                                      : currentLang === 'hi'
                                      ? 'विवरण देखें'
                                      : 'View Details'}
                                  </span>
                                </button>

                                <a
                                  href={office.directionsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#073997] hover:bg-[#10285D] text-white text-xs font-extrabold transition-colors min-h-[38px]"
                                >
                                  <Navigation className="w-3.5 h-3.5 text-[#FFEB00]" />
                                  <span>
                                    {currentLang === 'mr'
                                      ? 'Google Maps मार्ग'
                                      : currentLang === 'hi'
                                      ? 'Google Maps मार्ग'
                                      : 'Get Directions'}
                                  </span>
                                </a>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Verification Methodology Legend */}
      <section className="py-10 bg-[#F5F7FC] border-t border-slate-200">
        <div className="bva-container space-y-6">
          <div className="max-w-3xl space-y-1">
            <h2 className="text-xl font-black text-[#10285D] font-marathi">
              {currentLang === 'mr'
                ? 'तीन-स्तरीय प्रमाणन पद्धती व नकाशा श्रेय'
                : currentLang === 'hi'
                ? 'त्रि-स्तरीय सत्यापन प्रणाली एवं मानचित्र श्रेय'
                : 'Three-Tier Verification Standard & Map Attribution'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {currentLang === 'mr'
                ? 'कोणत्याही कार्यालयासाठी चुकीचे पिन, काल्पनिक फोन नंबर किंवा अपुष्ट कार्यालयीन वेळा दर्शवलेल्या नाहीत.'
                : 'No street pins, telephone numbers, staffing claims, or opening hours are fabricated. External routing opens Google Maps directly.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {(['officially_verified', 'publicly_listed', 'verification_required'] as const).map((status) => (
              <div key={status} className="rounded-xl bg-white border border-slate-200 p-5 space-y-2">
                <StatusLabel status={status} lang={currentLang} />
                <p className="text-xs text-slate-600 leading-relaxed">
                  {VERIFICATION_META[status].desc[currentLang]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Smooth Location Detail Drawer (Desktop right slide-over) & Bottom Sheet (Mobile) */}
      {selectedOffice && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-[#0A1838]/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="office-drawer-title"
          onClick={() => setSelectedOffice(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white text-[#17243D] rounded-t-3xl sm:rounded-none sm:rounded-l-2xl shadow-2xl max-h-[88vh] sm:max-h-full sm:h-full flex flex-col overflow-hidden"
          >
            {/* Mobile Drag Handle Visual */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <span className="w-10 h-1 rounded-full bg-slate-300" />
            </div>

            {/* Drawer Header (Light Alabaster Header with Gold Accent Line) */}
            <div className="px-6 py-5 bg-[#FAF9F5] text-[#0A1B42] border-b border-slate-200 flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-[11px] font-mono font-bold text-[#8C6A00] uppercase tracking-wider">
                  {t(selectedOffice.officeType, currentLang)} · PIN {selectedOffice.pinCode}
                </p>
                <h2
                  id="office-drawer-title"
                  className="text-xl font-black font-marathi leading-snug text-[#0A1B42]"
                >
                  {t(selectedOffice.name, currentLang)}
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setSelectedOffice(null)}
                aria-label="Close office details"
                className="p-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[#0A1B42] cursor-pointer shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
                <StatusLabel status={selectedOffice.verificationStatus} lang={currentLang} />
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {selectedOffice.lat.toFixed(4)}°N, {selectedOffice.lng.toFixed(4)}°E
                </span>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500">
                  {currentLang === 'mr' ? 'संपूर्ण पत्ता' : currentLang === 'hi' ? 'पूर्ण पता' : 'Full Address'}
                </p>
                <p className="text-sm font-semibold text-[#10285D] leading-relaxed">
                  {t(selectedOffice.address, currentLang)}
                </p>
                {selectedOffice.alternateOfficialAddress && (
                  <p className="text-xs text-slate-600 leading-relaxed pt-1">
                    {t(selectedOffice.alternateOfficialAddress, currentLang)}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#F5F7FC] rounded-xl p-4 border border-slate-200">
                <div>
                  <p className="text-[10px] font-mono uppercase text-slate-500">
                    {currentLang === 'mr' ? 'विभाग' : 'Zone'}
                  </p>
                  <p className="font-bold text-[#10285D] mt-0.5">
                    {t(selectedOffice.zoneLabel, currentLang)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-mono uppercase text-slate-500">
                    {currentLang === 'mr' ? 'मतदारसंघ' : 'Constituency'}
                  </p>
                  <p className="font-bold text-[#10285D] mt-0.5">{selectedOffice.constituency}</p>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-200">
                  <p className="text-[10px] font-mono uppercase text-slate-500">
                    {currentLang === 'mr' ? 'भौगोलिक स्थान अचूकता' : 'Coordinate Precision'}
                  </p>
                  <p className="font-semibold text-slate-700 mt-0.5">
                    {selectedOffice.coordinatePrecision === 'verified-landmark'
                      ? currentLang === 'mr'
                        ? 'प्रमाणित परिसर संदर्भ (अचूक प्रवेशद्वाराची खात्री करा)'
                        : 'Verified landmark precinct (confirm exact doorway on arrival)'
                      : currentLang === 'mr'
                      ? 'विभाग-स्तरीय भू-संदर्भ (पिनकोड/परिसर केंद्रित)'
                      : 'Locality-level geocoded reference (not street-door verified)'}
                  </p>
                </div>
              </div>

              {/* Telephone & Hours (Strictly Displayed Only When Confirmed) */}
              <div className="space-y-3 text-xs text-slate-700">
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#073997] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#10285D]">
                      {currentLang === 'mr' ? 'दूरध्वनी स्थिती' : 'Telephone Status'}
                    </p>
                    <p className="text-slate-600 mt-0.5">{t(selectedOffice.phoneNote, currentLang)}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[#073997] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#10285D]">
                      {currentLang === 'mr' ? 'कार्यालयीन वेळ' : 'Opening Hours'}
                    </p>
                    <p className="text-slate-600 mt-0.5">{t(selectedOffice.hoursNote, currentLang)}</p>
                  </div>
                </div>
              </div>

              {/* Source & Verification Note */}
              <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-4 space-y-1.5 text-xs text-amber-950">
                <p className="font-bold">
                  {currentLang === 'mr' ? 'स्रोत व पडताळणी टीप' : 'Source & Verification Note'}
                </p>
                <p className="leading-relaxed">{t(selectedOffice.verificationNote, currentLang)}</p>
                <p className="text-[11px] text-amber-900/80 pt-1">
                  <strong>{currentLang === 'mr' ? 'स्रोत:' : 'Source:'}</strong>{' '}
                  {t(selectedOffice.sourceLabel, currentLang)}
                </p>
                {selectedOffice.sourceUrl && (
                  <a
                    href={selectedOffice.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#073997] font-bold hover:underline pt-1"
                  >
                    <span>Open Source Document</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Drawer Actions Footer */}
            <div className="p-4 sm:p-5 bg-[#F5F7FC] border-t border-slate-200 flex flex-wrap items-center gap-2.5">
              <a
                href={selectedOffice.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#073997] hover:bg-[#10285D] text-white text-xs font-extrabold uppercase tracking-wider min-h-[44px]"
              >
                <Navigation className="w-4 h-4 text-[#FFEB00]" />
                <span>
                  {currentLang === 'mr'
                    ? 'Google Maps वर मार्ग पहा'
                    : currentLang === 'hi'
                    ? 'Google Maps में दिशा देखें'
                    : 'Open Google Maps Directions'}
                </span>
              </a>

              <button
                type="button"
                onClick={() => handleCopyAddress(selectedOffice)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-white border border-slate-300 hover:border-[#073997] text-[#10285D] text-xs font-bold cursor-pointer min-h-[44px]"
              >
                {copiedId === selectedOffice.id ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>{currentLang === 'mr' ? 'कॉपी झाले' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>{currentLang === 'mr' ? 'पत्ता कॉपी' : 'Copy Address'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
