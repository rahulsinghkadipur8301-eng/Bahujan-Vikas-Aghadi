import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  ExternalLink,
  Hammer,
  LocateFixed,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import { NagarsevakRecord } from '../data/dossier/nagarsevaks2026';
import { WARD_GEO_PROFILES, WardGeoProfile } from '../data/dossier/wardProfiles';
import { DevelopmentProjectRecord, Lang, RouteId, t } from '../data/dossier/types';
import {
  findWardByCoordinates,
  formatDistanceKm,
  getNagarsevakInitials,
  resolveWardLookupBundle,
  searchWardProfiles
} from '../utils/wardLookupMath';

interface FindMyWardLookupProps {
  currentLang: Lang;
  onNavigate?: (route: RouteId, subTab?: string, sourceSectionId?: string) => void;
  onJumpToFullRoster?: () => void;
}

type GeoStatus = 'idle' | 'locating' | 'detected' | 'outside-region' | 'denied' | 'unavailable';

interface DetectedGeoMeta {
  lat: number;
  lng: number;
  distanceKm: number;
  isInsideRegion: boolean;
}

const QUICK_AREAS: ReadonlyArray<{
  wardNumber: number;
  label: { mr: string; en: string; hi: string };
}> = [
  { wardNumber: 7, label: { mr: 'विरार (प.) · बोळींज', en: 'Virar West · Bolinj', hi: 'विरार (प.) · बोलिंज' } },
  { wardNumber: 4, label: { mr: 'विरार (पू.) · मनवेलपाडा', en: 'Virar East · Manvelpada', hi: 'विरार (पू.) · मनवेलपाडा' } },
  { wardNumber: 14, label: { mr: 'नालासोपारा (पू.) · आचोळे', en: 'Nalasopara East · Achole', hi: 'नालासोपारा (पू.) · आचोले' } },
  { wardNumber: 24, label: { mr: 'वसई (प.) · एव्हरशाईन', en: 'Vasai West · Evershine', hi: 'वसई (प.) · एवरशाइन' } },
  { wardNumber: 27, label: { mr: 'वसई किल्ला · सांडोर', en: 'Vasai Fort · Sandor', hi: 'वसई किला · सांडोर' } },
  { wardNumber: 29, label: { mr: 'नायगाव पूर्व · जुचंद्र', en: 'Naigaon East · Juchandra', hi: 'नायगांव पूर्व · जुचंद्र' } }
];

function getProjectStatusLabel(
  status: DevelopmentProjectRecord['projectStatus'],
  lang: Lang
): { label: string; toneClass: string } {
  if (status === 'completed') {
    return {
      label: lang === 'mr' ? 'पूर्ण' : lang === 'hi' ? 'पूर्ण' : 'Completed',
      toneClass: 'bg-emerald-50 text-emerald-800 border-emerald-200'
    };
  }
  if (status === 'under-construction') {
    return {
      label: lang === 'mr' ? 'प्रगतीपथावर' : lang === 'hi' ? 'निर्माणाधीन' : 'In Progress',
      toneClass: 'bg-blue-50 text-[#073997] border-blue-200'
    };
  }
  if (status === 'proposed') {
    return {
      label: lang === 'mr' ? 'प्रस्तावित / नियोजित' : lang === 'hi' ? 'प्रस्तावित / नियोजित' : 'Proposed / Planned',
      toneClass: 'bg-amber-50 text-amber-900 border-amber-200'
    };
  }
  return {
    label: lang === 'mr' ? 'सक्रिय सेवा' : lang === 'hi' ? 'सक्रिय सेवा' : 'Active Civic Focus',
    toneClass: 'bg-slate-100 text-[#0A1B42] border-slate-200'
  };
}

export const FindMyWardLookup: React.FC<FindMyWardLookupProps> = ({
  currentLang,
  onNavigate,
  onJumpToFullRoster
}) => {
  const [selectedWardNumber, setSelectedWardNumber] = useState<number>(24);
  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [geoStatus, setGeoStatus] = useState<GeoStatus>('idle');
  const [geoMeta, setGeoMeta] = useState<DetectedGeoMeta | null>(null);
  const [geoErrorMsg, setGeoErrorMsg] = useState<string>('');
  const [activeMember, setActiveMember] = useState<NagarsevakRecord | null>(null);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const hasAutoDetectedRef = useRef(false);

  const bundle = useMemo(
    () =>
      resolveWardLookupBundle(selectedWardNumber, {
        referenceLat: geoMeta?.isInsideRegion ? geoMeta.lat : undefined,
        referenceLng: geoMeta?.isInsideRegion ? geoMeta.lng : undefined
      }),
    [selectedWardNumber, geoMeta]
  );

  const suggestions = useMemo(
    () => searchWardProfiles(searchQuery).slice(0, 7),
    [searchQuery]
  );

  const applyCoordinates = useCallback((lat: number, lng: number) => {
    const match = findWardByCoordinates(lat, lng, WARD_GEO_PROFILES);
    setSelectedWardNumber(match.ward.wardNumber);
    setGeoMeta({
      lat,
      lng,
      distanceKm: match.distanceKm,
      isInsideRegion: match.isInsideRegion
    });
    setGeoStatus(match.isInsideRegion ? 'detected' : 'outside-region');
    setGeoErrorMsg('');
    setSearchQuery('');
    setDropdownOpen(false);
  }, []);

  const handleDetectLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus('unavailable');
      setGeoErrorMsg(
        currentLang === 'mr'
          ? 'तुमच्या ब्राउझरमध्ये GPS लोकेशन सुविधा उपलब्ध नाही. कृपया खाली तुमचा परिसर किंवा प्रभाग शोधा.'
          : currentLang === 'hi'
          ? 'आपके ब्राउज़र में GPS लोकेशन उपलब्ध नहीं है। कृपया नीचे अपना क्षेत्र या वार्ड खोजें।'
          : 'Browser geolocation is not supported on this device. Search your locality or ward below.'
      );
      return;
    }

    setGeoStatus('locating');
    setGeoErrorMsg('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        applyCoordinates(position.coords.latitude, position.coords.longitude);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGeoStatus('denied');
          setGeoErrorMsg(
            currentLang === 'mr'
              ? 'लोकेशन परवानगी नाकारली आहे. तुमचा परिसर (उदा. बोळींज, एव्हरशाईन, आचोळे) टाइप करून प्रभाग शोधा.'
              : currentLang === 'hi'
              ? 'लोकेशन अनुमति अस्वीकृत हुई। अपना क्षेत्र (जैसे बोलिंज, एवरशाइन, आचोले) लिखकर वार्ड खोजें।'
              : 'Location permission was declined. Type your locality (e.g. Bolinj, Evershine, Achole) or choose an area below.'
          );
        } else {
          setGeoStatus('unavailable');
          setGeoErrorMsg(
            currentLang === 'mr'
              ? 'सध्या GPS सिग्नल मिळू शकला नाही. कृपया पुन्हा प्रयत्न करा किंवा खाली परिसर निवडा.'
              : currentLang === 'hi'
              ? 'वर्तमान में GPS सिग्नल प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें या नीचे क्षेत्र चुनें।'
              : 'Could not lock onto GPS right now. Try again or select your locality below.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 9000,
        maximumAge: 60000
      }
    );
  }, [applyCoordinates, currentLang]);

  const detectLocationRef = useRef(handleDetectLocation);
  detectLocationRef.current = handleDetectLocation;

  // If the user has ALREADY granted browser geolocation permission earlier, detect once on initial mount without prompting
  useEffect(() => {
    if (hasAutoDetectedRef.current) return;
    if (typeof navigator === 'undefined' || !navigator.permissions || !navigator.geolocation) return;
    let cancelled = false;
    navigator.permissions
      .query({ name: 'geolocation' as PermissionName })
      .then((perm) => {
        if (!cancelled && !hasAutoDetectedRef.current && perm.state === 'granted') {
          hasAutoDetectedRef.current = true;
          detectLocationRef.current();
        }
      })
      .catch(() => {
        // Permissions API unavailable in some browsers; user can trigger via button
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    const onPointerDown = (ev: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(ev.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  // Close Nagarsevak profile modal on Escape
  useEffect(() => {
    if (!activeMember) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setActiveMember(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMember]);

  const handleSelectWard = (ward: WardGeoProfile) => {
    hasAutoDetectedRef.current = true;
    setSelectedWardNumber(ward.wardNumber);
    setSearchQuery('');
    setDropdownOpen(false);
    setGeoMeta(null);
    setGeoStatus('idle');
    setGeoErrorMsg('');
  };

  if (!bundle) return null;

  const { ward, nagarsevaks, isFullSweep, nearestOffice, nearestOfficeDistanceKm, projects } = bundle;

  return (
    <section
      id="find-my-ward"
      data-testid="find-my-ward-lookup"
      data-selected-ward={ward.wardNumber}
      data-geo-status={geoStatus}
      aria-labelledby="find-my-ward-heading"
      className="rounded-2xl border border-slate-200/95 bg-white shadow-[0_14px_40px_rgba(10,27,66,0.06)] overflow-hidden text-[#0A1B42]"
    >
      {/* Top Architectural Header + Geolocation & Search Controls */}
      <div className="bg-[#FAF9F5] border-b border-slate-200/90 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-[11px] font-mono font-extrabold uppercase tracking-[0.16em] text-[#073997]">
              <Compass className="w-3.5 h-3.5 text-[#D4A000] shrink-0" />
              <span>
                {currentLang === 'mr'
                  ? 'नागरिक प्रभाग शोधक · GPS व परिसर शोध'
                  : currentLang === 'hi'
                  ? 'नागरिक वार्ड खोजक · GPS एवं क्षेत्र खोज'
                  : 'CITIZEN WARD LOCATOR · GPS & LOCALITY LOOKUP'}
              </span>
            </div>
            <h3
              id="find-my-ward-heading"
              className="text-xl sm:text-2xl font-black text-[#0A1B42] font-marathi tracking-tight leading-snug"
            >
              {currentLang === 'mr'
                ? 'तुमचा प्रभाग, बविआ नगरसेवक आणि स्थानिक विकासकामे शोधा'
                : currentLang === 'hi'
                ? 'अपना वार्ड, बविआ नगरसेवक और स्थानीय विकास कार्य खोजें'
                : 'Find My Ward, BVA Nagarsevaks & Local Infrastructure'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {currentLang === 'mr'
                ? 'तुमचे सध्याचे GPS लोकेशन वापरा किंवा परिसर, पिनकोड, प्रभाग क्रमांक अथवा नगरसेवकाचे नाव टाइप करून तत्काळ माहिती मिळवा.'
                : currentLang === 'hi'
                ? 'अपने वर्तमान GPS लोकेशन का उपयोग करें या क्षेत्र, पिनकोड, वार्ड नंबर अथवा नगरसेवक का नाम लिखकर तुरंत जानकारी प्राप्त करें।'
                : 'Automatically detect your Vasai–Virar ward via GPS, or search any locality, PIN code, ward number, or Nagarsevak name.'}
            </p>
          </div>

          <button
            type="button"
            onClick={handleDetectLocation}
            disabled={geoStatus === 'locating'}
            aria-label={
              currentLang === 'mr'
                ? 'माझे GPS लोकेशन वापरून प्रभाग शोधा'
                : currentLang === 'hi'
                ? 'मेरा GPS लोकेशन उपयोग कर वार्ड खोजें'
                : 'Use My Location to detect ward'
            }
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#073997] hover:bg-[#0A1B42] disabled:opacity-70 text-[#FFF033] text-xs sm:text-sm font-extrabold tracking-wide shadow-sm cursor-pointer transition-colors shrink-0"
          >
            <LocateFixed
              className={`w-4 h-4 shrink-0 ${geoStatus === 'locating' ? 'animate-spin' : ''}`}
            />
            <span>
              {geoStatus === 'locating'
                ? currentLang === 'mr'
                  ? 'लोकेशन शोधत आहे...'
                  : currentLang === 'hi'
                  ? 'लोकेशन खोज रहा है...'
                  : 'Detecting Location...'
                : currentLang === 'mr'
                ? 'माझे लोकेशन वापरा (GPS)'
                : currentLang === 'hi'
                ? 'मेरा लोकेशन उपयोग करें (GPS)'
                : 'Use My Location (GPS)'}
            </span>
          </button>
        </div>

        {/* Search Input + Dropdown Autocomplete */}
        <div className="space-y-3">
          <div ref={searchContainerRef} className="relative">
            <label htmlFor="ward-locality-search" className="sr-only">
              {currentLang === 'mr'
                ? 'परिसर, पिनकोड, प्रभाग किंवा नगरसेवक शोधा'
                : currentLang === 'hi'
                ? 'क्षेत्र, पिनकोड, वार्ड या नगरसेवक खोजें'
                : 'Search locality, PIN code, ward number, or Nagarsevak'}
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="ward-locality-search"
              type="text"
              value={searchQuery}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder={
                currentLang === 'mr'
                  ? 'परिसर शोधा (उदा. बोळींज, एव्हरशाईन, आचोळे, माणिकपूर, 401303, प्रभाग 24)...'
                  : currentLang === 'hi'
                  ? 'क्षेत्र खोजें (उदा. बोलिंज, एवरशाइन, आचोले, माणिकपुर, 401303, वार्ड 24)...'
                  : 'Search locality, PIN, ward or Nagarsevak (e.g. Evershine City, Bolinj, Achole, Manickpur, 401303)...'
              }
              className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 bg-white text-sm text-[#0A1B42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#073997]/30 focus:border-[#073997]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDropdownOpen(false);
                }}
                aria-label="Clear locality search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {dropdownOpen && (
              <div
                role="listbox"
                aria-label="Matching Vasai-Virar wards"
                className="absolute z-30 left-0 right-0 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-[0_18px_40px_rgba(10,27,66,0.14)] max-h-72 overflow-y-auto divide-y divide-slate-100"
              >
                {suggestions.length === 0 ? (
                  <p className="px-4 py-3 text-xs text-slate-500">
                    {currentLang === 'mr'
                      ? 'जुळणारा प्रभाग आढळला नाही. दुसरा परिसर किंवा प्रभाग क्रमांक वापरून पहा.'
                      : currentLang === 'hi'
                      ? 'कोई मिलान वार्ड नहीं मिला। कृपया दूसरा क्षेत्र या वार्ड संख्या आज़माएँ।'
                      : 'No matching ward found. Try another Vasai–Virar locality, PIN code, or ward number.'}
                  </p>
                ) : (
                  suggestions.map((item) => (
                    <button
                      key={item.wardNumber}
                      type="button"
                      role="option"
                      aria-selected={item.wardNumber === selectedWardNumber}
                      onClick={() => handleSelectWard(item)}
                      className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F5F7FC] cursor-pointer transition-colors ${
                        item.wardNumber === selectedWardNumber ? 'bg-[#EFF4FF]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-[#0A1B42] truncate">
                          {t(item.areaTitle, currentLang)}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {t(item.zoneLabel, currentLang)} · PIN {item.pinCodes.join(', ')}
                        </p>
                      </div>
                      <span className="shrink-0 px-2.5 py-1 rounded-md bg-[#0A1B42] text-[#FFF033] text-[11px] font-mono font-extrabold">
                        {currentLang === 'mr'
                          ? `प्रभाग ${item.wardNumber}`
                          : currentLang === 'hi'
                          ? `वार्ड ${item.wardNumber}`
                          : `WARD ${item.wardNumber}`}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Quick Locality Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 mr-1">
              {currentLang === 'mr'
                ? 'जलद निवड:'
                : currentLang === 'hi'
                ? 'त्वरित चयन:'
                : 'Quick Select:'}
            </span>
            {QUICK_AREAS.map((area) => {
              const active = selectedWardNumber === area.wardNumber;
              return (
                <button
                  key={area.wardNumber}
                  type="button"
                  onClick={() => {
                    const found = WARD_GEO_PROFILES.find((w) => w.wardNumber === area.wardNumber);
                    if (found) handleSelectWard(found);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0A1B42] text-[#FFF033] border-[#0A1B42]'
                      : 'bg-white text-[#0A1B42] border-slate-200 hover:border-[#073997] hover:bg-[#EFF4FF]'
                  }`}
                >
                  {t(area.label, currentLang)}
                </button>
              );
            })}
          </div>

          {/* Geolocation Feedback Notices */}
          {geoStatus === 'detected' && geoMeta && (
            <div
              role="status"
              className="flex items-center justify-between flex-wrap gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {currentLang === 'mr'
                    ? `GPS द्वारे तुमचा परिसर शोधला गेला — प्रभाग ${ward.wardNumber} (${formatDistanceKm(geoMeta.distanceKm, currentLang)} अंतरावर)`
                    : currentLang === 'hi'
                    ? `GPS द्वारा आपका क्षेत्र पहचाना गया — वार्ड ${ward.wardNumber} (${formatDistanceKm(geoMeta.distanceKm, currentLang)} दूरी)`
                    : `Area automatically detected via GPS — Ward ${ward.wardNumber} (${formatDistanceKm(geoMeta.distanceKm, currentLang)} from ward center)`}
                </span>
              </div>
              <span className="font-mono text-[11px] text-emerald-700">
                {geoMeta.lat.toFixed(4)}°N, {geoMeta.lng.toFixed(4)}°E
              </span>
            </div>
          )}

          {geoStatus === 'outside-region' && geoMeta && (
            <div
              role="status"
              className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed"
            >
              <MapPin className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                {currentLang === 'mr'
                  ? `तुमचे सध्याचे GPS लोकेशन वसई–विरार महानगरपालिका हद्दीबाहेर (${formatDistanceKm(geoMeta.distanceKm, currentLang)}) दिसत आहे. सर्वात जवळचा प्रभाग ${ward.wardNumber} दाखवला आहे — तुम्ही वरील शोधातून कोणताही परिसर निवडू शकता.`
                  : currentLang === 'hi'
                  ? `आपका वर्तमान GPS लोकेशन वसई–विरार नगर निगम सीमा से बाहर (${formatDistanceKm(geoMeta.distanceKm, currentLang)}) है। निकटतम वार्ड ${ward.wardNumber} दिखाया गया है — आप ऊपर से कोई भी क्षेत्र चुन सकते हैं।`
                  : `Your current GPS location is outside Vasai–Virar municipal limits (${formatDistanceKm(geoMeta.distanceKm, currentLang)} away). Showing the nearest regional ward (Ward ${ward.wardNumber}) — or select any locality above.`}
              </span>
            </div>
          )}

          {geoErrorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs leading-relaxed"
            >
              <MapPin className="w-4 h-4 text-[#073997] shrink-0 mt-0.5" />
              <span>{geoErrorMsg}</span>
            </div>
          )}
        </div>
      </div>

      {/* Hydrated Ward Dashboard Body */}
      <div className="p-5 sm:p-7 space-y-7">
        {/* 1. Ward Identity Banner */}
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFD] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="shrink-0 w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-xl bg-[#0A1B42] text-[#FFF033] flex flex-col items-center justify-center border-2 border-[#D4A000]/70 shadow-sm">
                <span className="text-[10px] font-mono uppercase tracking-widest text-white/80">
                  {currentLang === 'mr' ? 'प्रभाग' : currentLang === 'hi' ? 'वार्ड' : 'WARD'}
                </span>
                <span className="text-2xl sm:text-3xl font-black font-mono leading-none tabular-nums">
                  {String(ward.wardNumber).padStart(2, '0')}
                </span>
              </div>

              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-bold text-[#073997]">
                  <span>{t(ward.zoneLabel, currentLang)}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>{t(ward.constituencyLabel, currentLang)}</span>
                </div>
                <h4 className="text-lg sm:text-xl font-black text-[#0A1B42] font-marathi leading-snug">
                  {t(ward.areaTitle, currentLang)}
                </h4>
                <p className="text-xs text-slate-600">
                  <span className="font-bold text-[#0A1B42]">
                    {currentLang === 'mr'
                      ? 'प्रमुख भाग: '
                      : currentLang === 'hi'
                      ? 'प्रमुख क्षेत्र: '
                      : 'Key Localities: '}
                  </span>
                  {ward.localities.map((l) => t(l, currentLang)).join(' · ')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap md:flex-col items-start md:items-end gap-2 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold border ${
                  isFullSweep
                    ? 'bg-[#FEFCE8] text-[#0A1B42] border-[#D4A000]/75'
                    : 'bg-white text-[#073997] border-slate-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#073997]" />
                <span>
                  {isFullSweep
                    ? currentLang === 'mr'
                      ? '४ / ४ पूर्ण बविआ पॅनेल विजय (२०२६)'
                      : currentLang === 'hi'
                      ? '4 / 4 पूर्ण बविआ पैनल जीत (2026)'
                      : '4 / 4 Full BVA Sweep (2026)'
                    : currentLang === 'mr'
                    ? `${nagarsevaks.length} निवडून आलेले बविआ नगरसेवक`
                    : currentLang === 'hi'
                    ? `${nagarsevaks.length} निर्वाचित बविआ नगरसेवक`
                    : `${nagarsevaks.length} Elected BVA Nagarsevaks`}
                </span>
              </span>
              <span className="text-[11px] font-mono font-semibold text-slate-500">
                PIN: {ward.pinCodes.join(' / ')}
              </span>
            </div>
          </div>

          {/* Ward Local Civic Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80">
            {ward.localCivicHighlights.map((highlight, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#073997] shrink-0 mt-0.5" />
                <span>{t(highlight, currentLang)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Elected BVA Nagarsevak Profiles for This Ward */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#073997]" />
              <h4 className="text-base sm:text-lg font-black text-[#0A1B42] font-marathi">
                {currentLang === 'mr'
                  ? `प्रभाग ${ward.wardNumber} — तुमचे बविआ नगरसेवक (${nagarsevaks.length})`
                  : currentLang === 'hi'
                  ? `वार्ड ${ward.wardNumber} — आपके बविआ नगरसेवक (${nagarsevaks.length})`
                  : `Ward ${ward.wardNumber} — Your Elected BVA Nagarsevaks (${nagarsevaks.length})`}
              </h4>
            </div>
            {onJumpToFullRoster && (
              <button
                type="button"
                onClick={onJumpToFullRoster}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#073997] hover:text-[#0A1B42] cursor-pointer"
              >
                <span>
                  {currentLang === 'mr'
                    ? 'सर्व ७० नगरसेवक पहा'
                    : currentLang === 'hi'
                    ? 'सभी 70 नगरसेवक देखें'
                    : 'View All 70 Nagarsevaks'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {nagarsevaks.map((member) => {
              const primaryName = member.localizedName[currentLang];
              const secondaryName =
                currentLang === 'en' ? member.localizedName.mr : member.localizedName.en;
              return (
                <article
                  key={member.seat}
                  className="rounded-xl border border-slate-200 bg-white hover:border-[#073997]/60 hover:shadow-md transition-all p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-10 h-10 rounded-lg bg-[#0A1B42] text-[#FFF033] font-mono font-black text-xs flex items-center justify-center border border-[#D4A000]/60 shrink-0">
                        {getNagarsevakInitials(member.name)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#EFF4FF] text-[#073997] border border-[#073997]/20 text-[11px] font-mono font-extrabold">
                          {currentLang === 'mr'
                            ? `जागा ${member.seat}`
                            : currentLang === 'hi'
                            ? `सीट ${member.seat}`
                            : `SEAT ${member.seat}`}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-0.5">
                      <h5 className="text-sm font-black text-[#0A1B42] font-marathi leading-snug">
                        {primaryName}
                      </h5>
                      <p className="text-[11px] text-slate-500 leading-snug">{secondaryName}</p>
                    </div>

                    <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#D4A000] shrink-0" />
                      <span>
                        {currentLang === 'mr'
                          ? `बविआ नगरसेवक · क्र. ${member.srNo}/७०`
                          : currentLang === 'hi'
                          ? `बविआ नगरसेवक · क्र. ${member.srNo}/70`
                          : `BVA Corporator · #${member.srNo} of 70`}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveMember(member)}
                    aria-label={`View profile for ${member.name}, Seat ${member.seat}`}
                    className="w-full py-2 px-3 rounded-lg bg-[#F5F7FC] hover:bg-[#073997] text-[#0A1B42] hover:text-[#FFF033] text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <span>
                      {currentLang === 'mr'
                        ? 'प्रोफाइल पहा'
                        : currentLang === 'hi'
                        ? 'प्रोफ़ाइल देखें'
                        : 'View Profile'}
                    </span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </article>
              );
            })}
          </div>
        </div>

        {/* 3. Nearest BVA Jansampark Office Strip */}
        <div className="rounded-xl border border-[#D4A000]/45 bg-[#FFFDF5] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#0A1B42] text-[#FFF033] flex items-center justify-center shrink-0 mt-0.5">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-extrabold text-[#073997] uppercase">
                <span>
                  {currentLang === 'mr'
                    ? 'सर्वात जवळचे बविआ जनसंपर्क कार्यालय'
                    : currentLang === 'hi'
                    ? 'निकटतम बविआ जनसंपर्क कार्यालय'
                    : 'NEAREST BVA JANSAMPARK OFFICE'}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#0A1B42] text-[#FFF033] text-[10px]">
                  {formatDistanceKm(nearestOfficeDistanceKm, currentLang)}
                </span>
              </div>
              <h4 className="text-sm sm:text-base font-black text-[#0A1B42] font-marathi">
                {t(nearestOffice.name, currentLang)}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                {t(nearestOffice.address, currentLang)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={nearestOffice.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#073997] hover:bg-[#0A1B42] text-[#FFF033] text-xs font-extrabold transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>
                {currentLang === 'mr'
                  ? 'मार्गदर्शक (Maps)'
                  : currentLang === 'hi'
                  ? 'दिशा-निर्देश (Maps)'
                  : 'Get Directions'}
              </span>
              <ExternalLink className="w-3 h-3" />
            </a>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('jansampark-karyalay', undefined, 'find-my-ward')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-[#0A1B42] text-xs font-extrabold cursor-pointer transition-colors"
              >
                <span>
                  {currentLang === 'mr'
                    ? 'सर्व १८ कार्यालये'
                    : currentLang === 'hi'
                    ? 'सभी 18 कार्यालय'
                    : 'All 18 Offices'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 4. Current Local Infrastructure Projects */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Hammer className="w-4 h-4 text-[#073997]" />
              <h4 className="text-base sm:text-lg font-black text-[#0A1B42] font-marathi">
                {currentLang === 'mr'
                  ? `प्रभाग ${ward.wardNumber} व परिसरातील प्रमुख पायाभूत प्रकल्प`
                  : currentLang === 'hi'
                  ? `वार्ड ${ward.wardNumber} एवं क्षेत्र की प्रमुख बुनियादी परियोजनाएँ`
                  : `Current Local & Regional Infrastructure Projects (Ward ${ward.wardNumber})`}
              </h4>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('development', undefined, 'find-my-ward')}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[#073997] hover:text-[#0A1B42] cursor-pointer"
              >
                <span>
                  {currentLang === 'mr'
                    ? 'संपूर्ण विकास अभिलेख पहा'
                    : currentLang === 'hi'
                    ? 'समग्र विकास अभिलेख देखें'
                    : 'All Development Dossiers'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((proj) => {
              const statusInfo = getProjectStatusLabel(proj.projectStatus, currentLang);
              return (
                <article
                  key={proj.id}
                  className="rounded-xl border border-slate-200 bg-white hover:border-[#073997]/50 p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-[#073997]">
                        {t(proj.sectorLabel, currentLang)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide ${statusInfo.toneClass}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    <h5 className="text-sm sm:text-base font-black text-[#0A1B42] font-marathi leading-snug">
                      {t(proj.title, currentLang)}
                    </h5>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                      {t(proj.shortSummary, currentLang)}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-[11px] text-slate-500 font-medium truncate max-w-[65%]">
                      {t(proj.implementingAuthority, currentLang)}
                    </span>
                    {onNavigate ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('development', proj.id, 'find-my-ward')}
                        className="inline-flex items-center gap-1 text-xs font-extrabold text-[#073997] hover:text-[#0A1B42] cursor-pointer shrink-0"
                      >
                        <span>
                          {currentLang === 'mr'
                            ? 'तपशील पहा'
                            : currentLang === 'hi'
                            ? 'विवरण देखें'
                            : 'Inspect Dossier'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <span className="text-[11px] font-mono text-slate-400">{proj.period}</span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {/* Accessible Nagarsevak Profile Detail Dialog */}
      {activeMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nagarsevak-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1B42]/65"
          onClick={() => setActiveMember(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-[#0A1B42]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#FAF9F5] border-b border-slate-200 p-5 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl bg-[#0A1B42] text-[#FFF033] font-mono font-black text-lg flex items-center justify-center border-2 border-[#D4A000]/70 shrink-0">
                  {getNagarsevakInitials(activeMember.name)}
                </div>
                <div>
                  <p className="text-[11px] font-mono font-extrabold text-[#073997] uppercase tracking-wider">
                    {currentLang === 'mr'
                      ? `VVCMC २०२६ बविआ नगरसेवक · जागा ${activeMember.seat}`
                      : currentLang === 'hi'
                      ? `VVCMC 2026 बविआ नगरसेवक · सीट ${activeMember.seat}`
                      : `VVCMC 2026 BVA NAGARSEVAK · SEAT ${activeMember.seat}`}
                  </p>
                  <h4
                    id="nagarsevak-modal-title"
                    className="text-lg sm:text-xl font-black text-[#0A1B42] font-marathi leading-snug"
                  >
                    {activeMember.localizedName[currentLang]}
                  </h4>
                  <p className="text-xs text-slate-600">
                    {activeMember.localizedName.mr} · {activeMember.localizedName.en}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveMember(null)}
                aria-label="Close Nagarsevak profile"
                className="p-1.5 rounded-lg text-slate-500 hover:text-[#0A1B42] hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F8FAFD] border border-slate-200 p-3">
                  <p className="text-[10px] font-mono uppercase text-slate-500">
                    {currentLang === 'mr' ? 'प्रभाग व जागा' : currentLang === 'hi' ? 'वार्ड व सीट' : 'Ward & Seat'}
                  </p>
                  <p className="font-black text-[#0A1B42] mt-0.5">
                    {currentLang === 'mr'
                      ? `प्रभाग ${activeMember.wardNumber} (${activeMember.seat})`
                      : currentLang === 'hi'
                      ? `वार्ड ${activeMember.wardNumber} (${activeMember.seat})`
                      : `Ward ${activeMember.wardNumber} (${activeMember.seat})`}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFD] border border-slate-200 p-3">
                  <p className="text-[10px] font-mono uppercase text-slate-500">
                    {currentLang === 'mr' ? 'अधिकृत यादी क्र.' : currentLang === 'hi' ? 'सूची क्रमांक' : 'Official Roster #'}
                  </p>
                  <p className="font-black text-[#0A1B42] mt-0.5">
                    #{activeMember.srNo} / 70 (VVCMC 2026)
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#F8FAFD] border border-slate-200 p-3.5 space-y-1">
                <p className="text-[11px] font-mono font-bold uppercase text-[#073997]">
                  {t(ward.zoneLabel, currentLang)} · {t(ward.constituencyLabel, currentLang)}
                </p>
                <p className="font-bold text-[#0A1B42]">{t(ward.areaTitle, currentLang)}</p>
                <p className="text-xs text-slate-600">
                  {ward.localities.map((l) => t(l, currentLang)).join(' · ')}
                </p>
              </div>

              <div className="rounded-xl bg-[#FFFDF5] border border-[#D4A000]/45 p-3.5 space-y-1.5">
                <p className="text-[11px] font-mono font-bold uppercase text-[#073997]">
                  {currentLang === 'mr'
                    ? 'संपर्क व जवळचे जनसंपर्क कार्यालय'
                    : currentLang === 'hi'
                    ? 'संपर्क एवं निकटतम जनसंपर्क कार्यालय'
                    : 'Ward Assistance & Nearest Jansampark Office'}
                </p>
                <p className="font-bold text-[#0A1B42]">{t(nearestOffice.name, currentLang)}</p>
                <p className="text-xs text-slate-600">{t(nearestOffice.address, currentLang)}</p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <a
                  href={nearestOffice.directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#073997] hover:bg-[#0A1B42] text-[#FFF033] text-xs font-extrabold transition-colors"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>
                    {currentLang === 'mr'
                      ? 'कार्यालयाचा मार्ग पहा'
                      : currentLang === 'hi'
                      ? 'कार्यालय का मार्ग देखें'
                      : 'Office Directions'}
                  </span>
                </a>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMember(null);
                      onNavigate('contact', undefined, 'find-my-ward');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#0A1B42] text-xs font-extrabold cursor-pointer transition-colors"
                  >
                    <span>
                      {currentLang === 'mr'
                        ? 'जनसंपर्क संदेश पाठवा'
                        : currentLang === 'hi'
                        ? 'जनसंपर्क संदेश भेजें'
                        : 'Contact Ward Desk'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
