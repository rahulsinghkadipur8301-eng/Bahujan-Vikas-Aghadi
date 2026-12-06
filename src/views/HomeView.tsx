import React, { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Award,
  Building2,
  ChevronDown,
  Clock,
  Droplets,
  ExternalLink,
  Flame,
  GraduationCap,
  Landmark,
  MapPin,
  Medal,
  Navigation,
  Newspaper,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users
} from 'lucide-react';
import { Hero } from '../components/Hero';
import { AmbientMotionBackdrop } from '../components/AmbientMotionBackdrop';
import { SectionHeader } from '../components/common/SectionHeader';
import { LeaderPortraitFrame } from '../components/leadership/LeaderPortraitFrame';
import { AppaAmcheVideoCard } from '../components/media/AppaAmcheVideoCard';
import { BvaVideoGallery } from '../components/media/BvaVideoGallery';
import { KshitijPodium3DShowcase } from '../components/KshitijPodium3DShowcase';

const Whistle3DCanvas = lazy(() =>
  import('../components/three/Whistle3DCanvas').then((m) => ({ default: m.Whistle3DCanvas }))
);
const DiscoverVasaiVirarExplorer = lazy(() =>
  import('../components/explore/DiscoverVasaiVirarExplorer').then((m) => ({
    default: m.DiscoverVasaiVirarExplorer
  }))
);
import { NagarsevakDirectory } from '../components/leadership/NagarsevakDirectory';
import { BvaMembershipSection } from '../components/membership/BvaMembershipSection';
import { EditorialAttributionLine, ProjectStatusTag } from '../components/common/SourceAttribution';
import { Lang, RouteId, t } from '../data/dossier/types';
import {
  HISTORICAL_TIMELINE,
  ORGANISATION_STRUCTURE,
  PARTY_IDENTITY
} from '../data/dossier/partyAndHistory';
import { PRINCIPAL_LEADERS } from '../data/dossier/leadersDossier';
import { WORK_CATEGORIES } from '../data/dossier/workDossier';
import { DEVELOPMENT_PROJECTS, SURYA_ALLOCATION_DATA } from '../data/dossier/developmentDossier';
import { ELECTION_CHART_SERIES } from '../data/dossier/visionAndElections';
import { BVA_HEAD_OFFICE, JANSAMPARK_OFFICES } from '../data/dossier/jansamparkOffices';
import { VASAI_VIRAR_DESTINATIONS } from '../data/destinations';

interface HomeViewProps {
  currentLang: Lang;
  onNavigate: (route: RouteId, subTab?: string, originSectionId?: string) => void;
  onJumpToNagarsevakRoster?: () => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const HomeView: React.FC<HomeViewProps> = ({
  currentLang,
  onNavigate,
  onJumpToNagarsevakRoster
}) => {
  const [showAllMobileTimeline, setShowAllMobileTimeline] = useState(false);
  const jumpToNagarsevakRoster = () => {
    if (onJumpToNagarsevakRoster) {
      onJumpToNagarsevakRoster();
      return;
    }
    const target = document.getElementById('nagarsevak-roster');
    if (target) {
      const offset = window.innerWidth < 640 ? 72 : 82;
      window.scrollTo({
        top: Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset),
        behavior: 'smooth'
      });
    } else {
      onNavigate('elections', 'nagarsevaks', 'home-elections');
    }
  };

  // Default to Sports & Kala-Krida so the VVCMC International Sports Complex Poster + motion graphics shine immediately
  const [activeWorkId, setActiveWorkId] = useState<string>(
    WORK_CATEGORIES.find((c) => c.id === 'sports')?.id || WORK_CATEGORIES[0].id
  );
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const kshitijTrackRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress: timelineScrollProgress } = useScroll({
    target: timelineRef,
    offset: ['start 78%', 'end 62%']
  });
  const timelineProgressScale = useSpring(timelineScrollProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.4
  });

  const activeWorkCategory =
    WORK_CATEGORIES.find((cat) => cat.id === activeWorkId) || WORK_CATEGORIES[0];

  const homeElectionSeries = useMemo(
    () => ELECTION_CHART_SERIES.filter((series) => series.bvaSeats > 0),
    []
  );

  // Curated flagship cards for balanced homepage pacing
  const featuredDevProjects = useMemo(() => DEVELOPMENT_PROJECTS.slice(1, 4), []);

  const suryaVvcmcPct = Math.round(
    (SURYA_ALLOCATION_DATA.vvcmcMld / SURYA_ALLOCATION_DATA.totalMld) * 100
  );
  const suryaMbmcPct = Math.round(
    (SURYA_ALLOCATION_DATA.mbmcMld / SURYA_ALLOCATION_DATA.totalMld) * 100
  );
  const suryaVillagesPct = 100 - suryaVvcmcPct - suryaMbmcPct;

  const verifiedOfficesCount = JANSAMPARK_OFFICES.filter(
    (o) => o.verificationStatus === 'officially_verified'
  ).length;
  const publiclyListedOfficesCount = JANSAMPARK_OFFICES.filter(
    (o) => o.verificationStatus === 'publicly_listed'
  ).length;

  const conceptualTag =
    currentLang === 'mr'
      ? 'संकल्पनात्मक चित्र'
      : currentLang === 'hi'
      ? 'संकल्पनात्मक चित्र'
      : 'Conceptual Illustration';

  const youthTelemetry = [
    {
      icon: Flame,
      value: '35+ Yrs',
      label: {
        mr: 'वसई कला-क्रीडा वारसा (१९९० पासून)',
        en: 'Vasai Kala-Krida Legacy (Since ~1990)',
        hi: 'वसई कला-क्रीडा परंपरा (1990 से)'
      },
      sub: {
        mr: '४०+ क्रीडा व सांस्कृतिक स्पर्धा',
        en: '40+ Athletic & Performing-Arts Disciplines',
        hi: '40+ खेल एवं सांस्कृतिक स्पर्धाएं'
      },
      pct: 92
    },
    {
      icon: Activity,
      value: '400m · 8-Lane',
      label: {
        mr: 'ऑलिम्पिक दर्जाचा IAAF सिंथेटिक ट्रॅक',
        en: 'IAAF Olympics-Standard Synthetic Track',
        hi: 'IAAF ओलंपिक मानक सिंथेटिक ट्रैक'
      },
      sub: {
        mr: 'आंतरराष्ट्रीय क्रीडा संकुल आराखडा',
        en: 'VVCMC International Sports Complex Vision',
        hi: 'VVCMC अंतर्राष्ट्रीय खेल परिसर विजन'
      },
      pct: 84
    },
    {
      icon: Trophy,
      value: '8 / 12',
      label: {
        mr: 'विकसित VVCMC महापालिका मैदाने',
        en: 'VVCMC Municipal Grounds Developed',
        hi: 'विकसित VVCMC नगर निगम मैदान'
      },
      sub: {
        mr: '६६.७% पूर्ण · ४ मैदाने प्रगतीपथावर',
        en: '66.7% Developed · 4 Grounds In Progress',
        hi: '66.7% पूर्ण · 4 निर्माणाधीन'
      },
      pct: 67
    },
    {
      icon: Medal,
      value: '₹5K – ₹40L',
      label: {
        mr: 'मनपा खेळाडू रोख प्रोत्साहन निधी',
        en: 'VVCMC Tiered Athlete Cash Incentives',
        hi: 'VVCMC खिलाड़ी नकद प्रोत्साहन निधि'
      },
      sub: {
        mr: 'जिल्हा · राज्य · राष्ट्रीय · आंतरराष्ट्रीय',
        en: 'District · State · National · International',
        hi: 'जिला · राज्य · राष्ट्रीय · अंतर्राष्ट्रीय'
      },
      pct: 100
    }
  ];

  const youthPillars = [
    {
      icon: Trophy,
      stat: '40+ Events',
      title: {
        mr: 'वसई कला-क्रीडा महोत्सव',
        en: 'Vasai Kala-Krida Mahotsav',
        hi: 'वसई कला-क्रीडा महोत्सव'
      },
      detail: {
        mr: 'दशकांपासून वसई–विरारच्या हजारो शालेय व खुल्या गटातील खेळाडू, नर्तक आणि कलाकारांना राज्य व राष्ट्रीय स्तरावर घडवणारे प्रादेशिक व्यासपीठ.',
        en: 'Decades-running civic arts and athletics festival spanning swimming, kabaddi, athletics, cricket, folk dance, and theatre for local youth.',
        hi: 'दशकों से वसई–विरार के हजारों खिलाड़ियों और युवाओं को मंच देने वाला भव्य कला-क्रीडा महोत्सव।'
      }
    },
    {
      icon: GraduationCap,
      stat: 'Mira Rd – Dahanu',
      title: {
        mr: 'स्थानिक बहुशाखीय उच्च शिक्षण',
        en: 'Accessible Regional Higher Education',
        hi: 'स्थानीय बहु-संकाय उच्च शिक्षा'
      },
      detail: {
        mr: 'विरार–वसई परिसरात अभियांत्रिकी, विधी, वास्तुकला, व्यवस्थापन व कला-विज्ञान महाविद्यालयांमुळे रोजच्या मुंबई प्रवासाविना गुणवत्तापूर्ण शिक्षण.',
        en: 'Multi-stream colleges in Virar–Vasai enabling students across the Palghar belt to earn degrees and technical qualifications closer to home.',
        hi: 'विरार–वसई में इंजीनियरिंग, विधि एवं विज्ञान महाविद्यालयों से विद्यार्थियों को स्थानीय स्तर पर उच्च शिक्षा।'
      }
    },
    {
      icon: Award,
      stat: '12 VVCMC Grounds',
      title: {
        mr: 'ऑलिम्पिक दर्जाच्या क्रीडा सुविधा',
        en: 'Olympic-Standard Sports Infrastructure',
        hi: 'ओलंपिक मानक खेल अवसंरचना'
      },
      detail: {
        mr: '४०० मी. ८-लेन IAAF सिंथेटिक ट्रॅक आराखडा, १२ महापालिका मैदाने (८ विकसित, ४ प्रगतीपथावर) व ₹५ हजार ते ₹४० लाख खेळाडू प्रोत्साहन योजना.',
        en: '400m 8-lane IAAF synthetic track vision, 12 listed municipal sports grounds (8 developed, 4 in progress), and ₹5K–₹40L athlete cash awards.',
        hi: '400 मी. सिंथेटिक ट्रैक विजन, 12 नगर निगम खेल मैदान और खिलाड़ियों हेतु ₹5 हजार से ₹40 लाख प्रोत्साहन।'
      }
    }
  ];

  const incentiveTiers = [
    {
      label: { mr: 'जिल्हा स्तर', en: 'District Level', hi: 'जिला स्तर' },
      range: '₹5,000+',
      pct: 25
    },
    {
      label: { mr: 'राज्य स्तर', en: 'State Level', hi: 'राज्य स्तर' },
      range: '₹25,000+',
      pct: 48
    },
    {
      label: { mr: 'राष्ट्रीय स्तर', en: 'National Level', hi: 'राष्ट्रीय स्तर' },
      range: '₹1L – ₹10L',
      pct: 74
    },
    {
      label: { mr: 'आंतरराष्ट्रीय / ऑलिम्पिक', en: 'International / Olympic', hi: 'अंतर्राष्ट्रीय / ओलंपिक' },
      range: 'Up to ₹40L',
      pct: 100
    }
  ];

  return (
    <div className="w-full overflow-x-clip bg-transparent">
      {/* 1. HOME — Gallery-Grade 3-Zone Leadership Hero with Living Motion */}
      <div id="home-hero">
        <Hero currentLang={currentLang} onNavigate={onNavigate} />
      </div>

      <div className="bva-section-divider" aria-hidden="true" />

      {/* 2. ABOUT — Pure Light Gallery Canvas + Centered Animated Header + Equal Top/Bottom Split */}
      <section id="home-about" className="bva-section scroll-mt-24 bg-white/84 backdrop-blur-[2px]">
        <AmbientMotionBackdrop variant="crisp" />
        <div className="bva-container relative z-10">
          <SectionHeader
            eyebrow={
              currentLang === 'mr'
                ? 'बविआ परिचय · अधिकृत नोंदणी ६ मार्च २००७'
                : currentLang === 'hi'
                ? 'बविआ परिचय · औपचारिक पंजीकरण 6 मार्च 2007'
                : 'ABOUT BVA · REGISTERED 6 MARCH 2007'
            }
            title={
              currentLang === 'mr'
                ? 'वसई–विरारच्या मातीत रुजलेला लोकशाही व विकासाचा प्रवास'
                : currentLang === 'hi'
                ? 'वसई–विरार की धरती से जुड़ी लोकतांत्रिक व विकास यात्रा'
                : 'Serving Vasai–Virar & Palghar Since the 1990s'
            }
            summary={
              currentLang === 'en'
                ? 'Bahujan Vikas Aaghadi is a local party built for the people of Vasai, Virar, Nalasopara, and Palghar — focused on everyday civic needs, education, water supply, and community growth.'
                : t(PARTY_IDENTITY.introParagraph, currentLang)
            }
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-stretch">
            {/* LEFT 6 COLS: Identity Crest, KPIs, APPA AMCHE Loop Video & CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
              className="lg:col-span-6 h-full rounded-3xl bg-[#FAF9F5] border border-[#E2E8F0] p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-2xs"
            >
              <div className="space-y-5">
                {/* Compact Integrated Royal Golden Emblem Identity Header */}
                <div className="flex items-center gap-3.5">
                  <img
                    src="/images/verified/bva_golden_emblem_kshitij.png"
                    data-testid="golden-emblem-crest"
                    alt={
                      currentLang === 'mr'
                        ? 'बहुजन विकास आघाडी सुवर्ण मानचिन्ह'
                        : currentLang === 'hi'
                        ? 'बहुजन विकास आघाडी स्वर्ण प्रतीक'
                        : 'Bahujan Vikas Aaghadi Golden Emblem'
                    }
                    loading="lazy"
                    className="w-12 h-12 sm:w-14 sm:h-14 object-contain drop-shadow-sm shrink-0"
                  />
                  <div className="border-l-2 border-[#D4A000]/60 pl-3.5">
                    <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#073997] font-display">
                      {currentLang === 'mr'
                        ? 'बहुजन विकास आघाडी · मानचिन्ह'
                        : currentLang === 'hi'
                        ? 'बहुजन विकास आघाडी · प्रतीक'
                        : 'BAHUJAN VIKAS AAGHADI · CREST'}
                    </p>
                    <p className="text-xs text-[#526075] font-marathi mt-0.5">
                      {currentLang === 'mr'
                        ? 'वसई–विरार–पालघर प्रादेशिक लोकचळवळ · निवडणूक चिन्ह: शिट्टी'
                        : currentLang === 'hi'
                        ? 'वसई–विरार–पालघर क्षेत्रीय जनसंगठन · चुनाव चिन्ह: सीटी'
                        : 'Regional Civic Movement of Vasai–Virar–Palghar · Symbol: Whistle'}
                    </p>
                  </div>
                </div>

                {/* Hairline Editorial KPI Bar */}
                <div className="grid grid-cols-3 divide-x divide-[#E2E8F0] rounded-2xl bg-white border border-[#E2E8F0] py-3 px-1 min-[375px]:px-2">
                  {[
                    {
                      value: '6 Mar 2007',
                      label:
                        currentLang === 'mr'
                          ? 'अधिकृत ECI नोंदणी'
                          : currentLang === 'hi'
                          ? 'औपचारिक ECI पंजीकरण'
                          : 'ECI Registration',
                      isMandateLink: false
                    },
                    {
                      value: '71 / 115',
                      label:
                        currentLang === 'mr'
                          ? '२०२६ VVCMC बहुमत'
                          : currentLang === 'hi'
                          ? '2026 VVCMC बहुमत'
                          : '2026 VVCMC Mandate',
                      isMandateLink: true
                    },
                    {
                      value: '403 MLD',
                      label:
                        currentLang === 'mr'
                          ? 'MMRDA सूर्य योजना'
                          : currentLang === 'hi'
                          ? 'MMRDA सूर्य योजना'
                          : 'MMRDA Surya Scheme',
                      isMandateLink: false
                    }
                  ].map((kpi) =>
                    kpi.isMandateLink ? (
                      <button
                        key={kpi.value}
                        type="button"
                        data-testid="mandate-71-about-link"
                        onClick={jumpToNagarsevakRoster}
                        aria-label={
                          currentLang === 'mr'
                            ? '७१ / ११५ · २०२६ VVCMC बहुमत — ७० बविआ नगरसेवक यादी पहा'
                            : currentLang === 'hi'
                            ? '71 / 115 · 2026 VVCMC बहुमत — 70 बविआ नगरसेवक सूची देखें'
                            : '71 / 115 · 2026 VVCMC Mandate — Jump to 70 BVA Nagarsevaks Roster'
                        }
                        className="group px-1 min-[375px]:px-2 sm:px-3 py-1 -my-1 rounded-xl text-center hover:bg-[#FEFCE8] active:bg-[#FFF033]/50 transition-colors cursor-pointer min-h-[48px] flex flex-col items-center justify-center focus-visible:outline-2 focus-visible:outline-[#073997]"
                      >
                        <p className="text-xs min-[375px]:text-sm sm:text-xl font-black text-[#073997] group-hover:text-[#0A1B42] font-display tabular-nums inline-flex items-center gap-0.5">
                          <span>{kpi.value}</span>
                          <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#D4A000] group-hover:translate-x-0.5 transition-transform shrink-0" />
                        </p>
                        <p className="text-[9.5px] min-[375px]:text-[10px] sm:text-[11px] font-bold text-[#073997]/90 group-hover:text-[#0A1B42] mt-0.5 leading-tight underline decoration-[#D4A000]/70 underline-offset-2">
                          {kpi.label}
                        </p>
                      </button>
                    ) : (
                      <div key={kpi.value} className="px-1 min-[375px]:px-2 sm:px-3 text-center flex flex-col items-center justify-center">
                        <p className="text-xs min-[375px]:text-sm sm:text-xl font-black text-[#0A1B42] font-display tabular-nums">
                          {kpi.value}
                        </p>
                        <p className="text-[9.5px] min-[375px]:text-[10px] sm:text-[11px] font-medium text-[#526075] mt-0.5 leading-tight">
                          {kpi.label}
                        </p>
                      </div>
                    )
                  )}
                </div>

                {/* High-Quality Autoplay Loop Video ("APPA AMCHE") */}
                <AppaAmcheVideoCard currentLang={currentLang} />
              </div>

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('about', 'identity', 'home-about')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 min-h-[46px] rounded-xl bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] border border-[#0A1B42]/25 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors shadow-xs text-center"
                >
                  <span>
                    {currentLang === 'mr'
                      ? 'सविस्तर परिचय व इतिहास'
                      : currentLang === 'hi'
                      ? 'संपूर्ण परिचय एवं इतिहास'
                      : 'Read Full Party Profile'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#0A1B42] shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('jansampark-karyalay', undefined, 'home-about')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 min-h-[46px] rounded-xl bg-white hover:bg-[#FAF9F5] border border-[#0A1B42]/20 hover:border-[#0A1B42] text-[#0A1B42] text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors text-center"
                >
                  <Building2 className="w-4 h-4 text-[#073997] shrink-0" />
                  <span>
                    {currentLang === 'mr'
                      ? 'जनसंपर्क कार्यालय निर्देशिका'
                      : currentLang === 'hi'
                      ? 'जनसंपर्क कार्यालय निर्देशिका'
                      : 'Jansampark Directory'}
                  </span>
                </button>
              </div>
            </motion.div>

            {/* RIGHT 6 COLS: Equal-Height Studio Frame Hosting "Aaple Appa" Portrait */}
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: false, amount: 0.2 }}
              transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
              className="lg:col-span-6 h-full rounded-3xl bg-gradient-to-b from-[#FFFDF4] via-[#FAF9F5] to-[#F5F1E2] border border-[#E2E8F0] p-6 sm:p-7 relative flex flex-col items-center justify-between overflow-hidden shadow-2xs"
            >
              <div
                aria-hidden="true"
                className="bva-halo-breathe pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[310px] h-[310px] sm:w-[400px] sm:h-[400px] rounded-full"
                style={{
                  background:
                    'radial-gradient(circle, rgba(255, 240, 51, 0.28) 0%, rgba(212, 160, 0, 0.14) 48%, rgba(255, 255, 255, 0) 74%)'
                }}
              />
              <motion.div
                aria-hidden="true"
                animate={{ rotate: 360 }}
                transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[380px] sm:h-[380px] rounded-full border border-dashed border-[#0A1B42]/12"
              />

              <p className="relative z-10 text-[11px] font-bold uppercase tracking-[0.22em] text-[#073997] font-display text-center">
                {currentLang === 'mr'
                  ? 'आपले अप्पा · लोकनेते हितेंद्र ठाकूर'
                  : currentLang === 'hi'
                  ? 'आपले अप्पा · लोकनेता हितेंद्र ठाकुर'
                  : 'AAPLE APPA · PRINCIPAL LEADER HITENDRA THAKUR'}
              </p>

              <motion.img
                src="/images/verified/aaple_appa_political_poster.png"
                data-testid="aaple-appa-poster"
                alt={
                  currentLang === 'mr'
                    ? 'आपले अप्पा — वसई-विरार-पालघरचे लाडके लोकनेते हितेंद्र ठाकूर'
                    : currentLang === 'hi'
                    ? 'आपले अप्पा — वसई-विरार-पालघर के लोकनेता हितेंद्र ठाकुर'
                    : 'Aaple Appa — Hitendra Thakur addressing Vasai–Virar–Palghar'
                }
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                className="relative z-10 w-auto max-w-[300px] sm:max-w-[360px] max-h-[420px] aspect-[3/4] object-contain drop-shadow-[0_22px_38px_rgba(10,27,66,0.18)] select-none my-2"
              />

              <p className="relative z-10 text-xs font-semibold text-[#526075] font-marathi text-center pt-3 border-t border-[#0A1B42]/10 w-full">
                {currentLang === 'mr'
                  ? 'वसई–विरार–पालघरच्या सर्वांगीण प्रगतीचा लोकसंपर्क विकासाचा ध्यास'
                  : currentLang === 'hi'
                  ? 'वसई–विरार–पालघर के सर्वांगीण विकास व जनसंपर्क का नेतृत्व'
                  : 'Decades of grassroots regional representation across Vasai–Virar–Palghar'}
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      <div className="bva-section-divider" aria-hidden="true" />

      {/* 3. BVA VIDEO GALLERY — Light Gallery Canvas Right After About */}
      <BvaVideoGallery
        currentLang={currentLang}
        variant="homepage"
        onOpenMediaPage={() => onNavigate('media', undefined, 'home-videos')}
      />

      <div className="bva-section-divider" aria-hidden="true" />

      {/* 4. LEADERSHIP — Centered Animated Header + Equal-Height 3-Leader Cards + Light Horizontal Org Band */}
      <section id="home-leadership" className="bva-section scroll-mt-24 bg-white/84 backdrop-blur-[2px]">
        <AmbientMotionBackdrop variant="crisp" />
        <div className="bva-container relative z-10 space-y-6">
          <SectionHeader
            eyebrow={
              currentLang === 'mr'
                ? 'प्रमुख राजकीय नेतृत्व · वसई · नालासोपारा · बोईसर'
                : currentLang === 'hi'
                ? 'प्रमुख राजनीतिक नेतृत्व · वसई · नालासोपारा · बोईसर'
                : 'PRINCIPAL LEADERSHIP · VASAI · NALASOPARA · BOISAR'
            }
            title={
              currentLang === 'mr'
                ? 'बविआचे तीन प्रमुख लोकप्रतिनिधी व नेते'
                : currentLang === 'hi'
                ? 'बविआ के तीन प्रमुख जनप्रतिनिधि एवं नेता'
                : 'Our Key Leaders Across Vasai–Virar & Boisar'
            }
            summary={
              currentLang === 'mr'
                ? 'वसई, नालासोपारा आणि बोईसर मतदारसंघांतील बविआच्या प्रमुख लोकप्रतिनिधींचे प्रमाणित चरित्र, विधीमंडळ कार्य व सविस्तर व्हिडिओ अभिलेख.'
                : currentLang === 'hi'
                ? 'वसई, नालासोपारा और बोईसर के प्रमुख बविआ जनप्रतिनिधियों के प्रमाणित अभिलेख, विधायी कार्य एवं संपूर्ण परिचय।'
                : 'Explore public-service records, regional milestones, and speeches of BVA’s main leaders representing Vasai, Nalasopara, and Boisar.'
            }
          >
            <button
              type="button"
              onClick={() => onNavigate('leadership', undefined, 'home-leadership')}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] border border-[#0A1B42]/25 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
            >
              <span>
                {currentLang === 'mr'
                  ? 'सर्व नेतृत्व चरित्रे पहा'
                  : currentLang === 'hi'
                  ? 'सभी नेतृत्व विवरण देखें'
                  : 'Explore All Profiles'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </SectionHeader>

          {/* Equal-Height Ultra-Scannable 3-Leader Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {PRINCIPAL_LEADERS.map((leader, idx) => (
              <motion.article
                key={leader.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.18 }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE_OUT_EXPO }}
                className="group h-full rounded-2xl border border-[#E2E8F0] bg-[#FAF9F5] hover:bg-white overflow-hidden flex flex-col justify-between hover:border-[#0A1B42]/60 hover:shadow-[0_18px_42px_rgba(10,27,66,0.09)] hover:-translate-y-1 transition-all duration-300"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate('leadership', leader.id, 'home-leadership')}
                    className="w-full text-left cursor-pointer block"
                    aria-label={`Open full profile for ${t(leader.name, currentLang)}`}
                  >
                    <LeaderPortraitFrame
                      leaderId={leader.id}
                      src={leader.portraitSrc}
                      alt={t(leader.name, currentLang)}
                      kicker={t(leader.constituency, currentLang)}
                      title={t(leader.name, currentLang)}
                      heightClass="h-[320px]"
                    />
                  </button>

                  <div className="p-5 space-y-3">
                    <p className="text-xs font-bold text-[#073997] line-clamp-1">
                      {t(leader.designation, currentLang)}
                    </p>

                    <div className="grid grid-cols-2 divide-x divide-[#E2E8F0] pt-2.5 border-t border-[#E2E8F0]">
                      {leader.verifiedMetrics.slice(0, 2).map((metric, mIdx) => (
                        <div key={mIdx} className={mIdx === 0 ? 'pr-3' : 'pl-3'}>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                            {t(metric.label, currentLang)}
                          </p>
                          <p className="text-xs font-extrabold text-[#0A1B42] font-marathi mt-0.5">
                            {t(metric.value, currentLang)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-white flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#64748B]">
                    {currentLang === 'mr' ? 'व्हिडिओ व संपूर्ण अभिलेख' : 'Video & Full Record'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('leadership', leader.id, 'home-leadership')}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#073997] hover:text-[#0A1B42] cursor-pointer min-h-[36px]"
                  >
                    <span>
                      {currentLang === 'mr'
                        ? 'पूर्ण चरित्र'
                        : currentLang === 'hi'
                        ? 'संपूर्ण परिचय'
                        : 'Full Profile'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </motion.article>
            ))}
          </div>

          {/* HIGHLIGHTED SPOTLIGHT BAND: JANSAMPARK & ORGANISATION · 1 HQ + 17 OFFICES (Central Head Office, Virar West) */}
          <motion.div
            id="home-organisation"
            data-testid="jansampark-hq-highlight"
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.14 }}
            transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
            className="rounded-3xl bg-gradient-to-br from-[#FFFDF2] via-[#FDF5D7] to-[#F9EDC4] text-[#0A1B42] border-2 border-[#D4A000] overflow-hidden shadow-[0_22px_52px_rgba(212,160,0,0.16),0_6px_18px_rgba(10,27,66,0.06)] relative"
          >
            {/* Golden-Navy Signature Highlight Bar */}
            <div
              aria-hidden="true"
              className="h-[5px] w-full bg-gradient-to-r from-[#0A1B42] via-[#D4A000] via-50% to-[#0A1B42]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(255, 240, 51, 0.42) 0%, rgba(212, 160, 0, 0.12) 55%, transparent 74%)'
              }}
            />

            <div className="relative z-10 p-6 sm:p-8 space-y-6">
              {/* Top Highlight Status Bar + 3 Metric Medallions */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#D4A000]/35">
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-white/90 border border-[#D4A000]/55 shadow-2xs w-fit">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D4A000] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#0A1B42]" />
                  </span>
                  <ShieldCheck className="w-4 h-4 text-[#073997]" />
                  <span className="text-[11px] font-black uppercase tracking-[0.18em] text-[#0A1B42] font-display">
                    {currentLang === 'mr'
                      ? `जनसंपर्क व संघटना · 1 मुख्यालय + ${JANSAMPARK_OFFICES.length} कार्यालये`
                      : currentLang === 'hi'
                      ? `जनसंपर्क एवं संगठन · 1 मुख्यालय + ${JANSAMPARK_OFFICES.length} कार्यालय`
                      : `JANSAMPARK & ORGANISATION · 1 HQ + ${JANSAMPARK_OFFICES.length} OFFICES`}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {[
                    {
                      val: '01',
                      lbl: currentLang === 'mr' ? 'केंद्रीय मुख्यालय' : currentLang === 'hi' ? 'केंद्रीय मुख्यालय' : 'Central HQ'
                    },
                    {
                      val: String(JANSAMPARK_OFFICES.length),
                      lbl: currentLang === 'mr' ? 'जनसंपर्क केंद्रे' : currentLang === 'hi' ? 'जनसंपर्क कार्यालय' : 'Offices'
                    },
                    {
                      val: String(ORGANISATION_STRUCTURE.length),
                      lbl: currentLang === 'mr' ? 'संघटना विभाग' : currentLang === 'hi' ? 'संगठन प्रकोष्ठ' : 'Org Wings'
                    }
                  ].map((stat) => (
                    <div
                      key={stat.lbl}
                      className="rounded-xl bg-white/95 border border-[#D4A000]/45 px-2 sm:px-3 py-2 text-center shadow-2xs"
                    >
                      <p className="text-base sm:text-lg font-black text-[#0A1B42] font-display leading-none tabular-nums">
                        {stat.val}
                      </p>
                      <p className="text-[9.5px] sm:text-[10px] font-bold text-[#526075] font-marathi mt-0.5 leading-tight">
                        {stat.lbl}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Core 12-Col Highlight Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-5 space-y-2.5">
                  <h3 className="text-xl sm:text-2xl font-black font-marathi leading-snug text-[#0A1B42]">
                    {t(BVA_HEAD_OFFICE.name, currentLang)}
                  </h3>
                  <div className="rounded-2xl bg-white/90 border border-[#0A1B42]/14 p-3.5 flex items-start gap-2.5 shadow-2xs">
                    <MapPin className="w-4 h-4 text-[#073997] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs sm:text-[13px] font-semibold text-[#1E293B] leading-relaxed">
                        {t(BVA_HEAD_OFFICE.address, currentLang)}
                      </p>
                      <p className="text-[11px] font-mono font-bold text-[#073997]">
                        {verifiedOfficesCount} Verified · {publiclyListedOfficesCount} Publicly Listed
                      </p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-4 grid grid-cols-2 gap-3 border-y lg:border-y-0 lg:border-x border-[#D4A000]/35 py-4 lg:py-0 lg:px-5">
                  {ORGANISATION_STRUCTURE.map((unit, idx) => (
                    <div
                      key={unit.id}
                      className="rounded-xl bg-white/85 border border-[#0A1B42]/10 p-2.5 space-y-0.5"
                    >
                      <p className="text-[10px] font-mono text-[#9B7400] font-black">0{idx + 1}</p>
                      <p className="text-xs font-extrabold text-[#0A1B42] font-marathi leading-snug line-clamp-1">
                        {t(unit.title, currentLang)}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-3 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('jansampark-karyalay', undefined, 'home-leadership')}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[46px] rounded-xl bg-[#0A1B42] hover:bg-[#073997] text-[#FFF033] border border-[#0A1B42] text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors shadow-sm"
                  >
                    <Building2 className="w-4 h-4" />
                    <span>{currentLang === 'mr' ? 'कार्यालय नकाशा पहा' : 'Open Office Map'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={BVA_HEAD_OFFICE.directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-[#FFF033] border-2 border-[#0A1B42]/25 hover:border-[#0A1B42] text-[#0A1B42] text-xs font-extrabold tracking-wide transition-colors"
                  >
                    <Navigation className="w-3.5 h-3.5 text-[#073997]" />
                    <span>{currentLang === 'mr' ? 'Google Maps मार्ग' : 'Head Office Directions'}</span>
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="bva-section-divider" aria-hidden="true" />

      {/* 5. HISTORICAL MILESTONES — Centered Animated Header + Scroll-Driven Rail + Equal-Height Grid */}
      <section id="home-history" className="bva-section scroll-mt-24 bg-[#FAF9F5]/86 backdrop-blur-[2px] text-[#0A1B42]">
        <AmbientMotionBackdrop variant="warm" />
        <div ref={timelineRef} className="bva-container relative z-10 space-y-5">
          <SectionHeader
            eyebrow={
              currentLang === 'mr'
                ? `ऐतिहासिक प्रवास · १९९०–२०२६ · ${HISTORICAL_TIMELINE.length} प्रमुख टप्पे`
                : currentLang === 'hi'
                ? `ऐतिहासिक यात्रा · 1990–2026 · ${HISTORICAL_TIMELINE.length} प्रमुख पड़ाव`
                : 'KEY HISTORICAL MILESTONES · 1990–2026'
            }
            title={
              currentLang === 'mr'
                ? 'नोंदणीपूर्व कार्यापासून २०२६ महापालिका बहुमतापर्यंत'
                : currentLang === 'hi'
                ? 'क्षेत्रीय जनसंगठन से 2026 नगर निगम बहुमत तक'
                : 'Our Journey From 1990 to the 2026 Municipal Win'
            }
            summary={
              currentLang === 'mr'
                ? 'वसई–विरारमधील स्थानिक संघटन, ६ मार्च २००७ रोजी निवडणूक आयोग नोंदणी, महापालिका स्थापना आणि २०२६ च्या ७१ जागांच्या निर्णायक बहुमतापर्यंतचा प्रमाणित कालक्रम.'
                : currentLang === 'hi'
                ? 'वसई–विरार के स्थानीय जनसंगठन, 6 मार्च 2007 के निर्वाचन आयोग पंजीकरण और 2026 के 71-सीट नगर निगम बहुमत तक का प्रमाणित कालक्रम।'
                : 'Follow six major milestones — from early local work in the 1990s and party registration in 2007 to winning 71 of 115 seats in the 2026 civic polls.'
            }
          >
            <button
              type="button"
              onClick={() => onNavigate('about', 'timeline', 'home-history')}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-[#FFF033] text-[#0A1B42] border border-[#0A1B42]/20 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
            >
              <span>
                {currentLang === 'mr'
                  ? 'संपूर्ण इतिहास पहा'
                  : currentLang === 'hi'
                  ? 'संपूर्ण इतिहास देखें'
                  : 'Open Cited Timeline'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </SectionHeader>

          {/* DESKTOP & TABLET Scroll-Driven Golden Progress Rail (md+) */}
          <div className="hidden md:block relative pt-1 pb-1">
            <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
              <motion.div
                style={{ scaleX: timelineProgressScale, transformOrigin: 'left' }}
                className="h-full w-full bg-gradient-to-r from-[#0A1B42] via-[#D4A000] to-[#FFF033]"
              />
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
              {HISTORICAL_TIMELINE.map((item) => (
                <button
                  key={`tick-${item.id}`}
                  type="button"
                  onClick={() => onNavigate(item.relatedRoute || 'about', 'timeline', 'home-history')}
                  className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#0A1B42] hover:text-[#073997] cursor-pointer shrink-0 tabular-nums"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFF033] ring-2 ring-[#0A1B42]" />
                  <span>{item.year}</span>
                </button>
              ))}
            </div>
          </div>

          {/* MOBILE-FIRST VERTICAL TIMELINE (< md) — Shows Key 3 Milestones First + Clean Show More / Show Less */}
          <div data-testid="mobile-vertical-timeline" className="md:hidden space-y-4">
            <div className="relative pl-7 space-y-4">
              <div
                aria-hidden="true"
                className="absolute left-[11px] top-3 bottom-3 w-[3px] rounded-full bg-gradient-to-b from-[#0A1B42] via-[#073997] to-[#D4A000]"
              />
              {(showAllMobileTimeline
                ? HISTORICAL_TIMELINE
                : HISTORICAL_TIMELINE.slice(0, 3)
              ).map((item, idx) => (
                <div key={`mobile-tl-${item.id}`} className="relative">
                  {/* Vertical Spine Milestone Node (outside overflow-hidden card so never clipped) */}
                  <span
                    aria-hidden="true"
                    className="absolute -left-[24px] top-4 z-10 w-4 h-4 rounded-full bg-[#FFF033] ring-[3px] ring-[#0A1B42] shadow-xs"
                  />

                  <motion.article
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.36, delay: Math.min(idx * 0.04, 0.16), ease: EASE_OUT_EXPO }}
                    onClick={() => onNavigate(item.relatedRoute || 'about', 'timeline', 'home-history')}
                    className="cursor-pointer rounded-2xl border border-[#DCE3EE] bg-white overflow-hidden shadow-xs active:scale-[0.99] transition-transform"
                  >
                    <div className="px-4 pt-3 pb-2.5 flex items-center justify-between gap-2 border-b border-[#EEF2F7] bg-[#FAF9F5]">
                      <span className="text-lg font-black text-[#0A1B42] font-mono tabular-nums leading-none">
                        {item.year}
                      </span>
                      <span className="text-[11px] font-bold text-[#073997] font-mono">
                        {item.exactDate || item.year}
                      </span>
                    </div>

                    {item.imageSrc && (
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#EAEDF5]">
                        <img
                          src={item.imageSrc}
                          alt={t(item.imageCaption, currentLang)}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    )}

                    <div className="p-4 space-y-2">
                      <h3 className="text-[17px] font-black text-[#0A1B42] font-marathi leading-snug">
                        {t(item.title, currentLang)}
                      </h3>
                      <p className="text-[14px] text-[#334155] leading-[1.62] font-marathi">
                        {t(item.summary, currentLang)}
                      </p>
                    </div>

                    <div className="px-4 py-2.5 border-t border-[#EEF2F7] bg-[#FCFBF8] flex items-center justify-between text-xs font-bold text-[#073997] min-h-[46px]">
                      <span className="text-[11.5px] font-medium text-[#64748B]">
                        {item.sourceIds.length} {currentLang === 'mr' ? 'संदर्भ' : currentLang === 'hi' ? 'संदर्भ' : 'Sources'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0A1B42]">
                        <span>{currentLang === 'mr' ? 'तपशील' : currentLang === 'hi' ? 'विवरण' : 'Inspect'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </motion.article>
                </div>
              ))}
            </div>

            {HISTORICAL_TIMELINE.length > 3 && (
              <button
                type="button"
                data-testid="mobile-timeline-toggle-btn"
                aria-expanded={showAllMobileTimeline}
                onClick={() => setShowAllMobileTimeline((prev) => !prev)}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white hover:bg-[#FEFCE8] active:bg-[#FFF033]/50 border border-[#0A1B42]/20 text-[13.5px] font-extrabold text-[#0A1B42] font-marathi flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-2xs"
              >
                <span>
                  {showAllMobileTimeline
                    ? currentLang === 'mr'
                      ? 'कमी टप्पे दाखवा'
                      : currentLang === 'hi'
                      ? 'कम पड़ाव दिखाएँ'
                      : 'Show Fewer Milestones'
                    : currentLang === 'mr'
                    ? `सर्व ${HISTORICAL_TIMELINE.length} ऐतिहासिक टप्पे पहा (+${HISTORICAL_TIMELINE.length - 3})`
                    : currentLang === 'hi'
                    ? `सभी ${HISTORICAL_TIMELINE.length} ऐतिहासिक पड़ाव देखें (+${HISTORICAL_TIMELINE.length - 3})`
                    : `Show All ${HISTORICAL_TIMELINE.length} Milestones (+${HISTORICAL_TIMELINE.length - 3} more)`}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#073997] transition-transform duration-200 ${
                    showAllMobileTimeline ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}
          </div>

          {/* DESKTOP & TABLET Equal-Height Timeline Grid (md+) */}
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {HISTORICAL_TIMELINE.map((item, idx) => (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.2 }}
                whileHover={{ y: -4 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min((idx % 3) * 0.07, 0.2),
                  ease: EASE_OUT_EXPO
                }}
                onClick={() => onNavigate(item.relatedRoute || 'about', 'timeline', 'home-history')}
                className="group h-full cursor-pointer rounded-2xl border border-[#E2E8F0] hover:border-[#0A1B42]/55 bg-white overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-[0_14px_34px_rgba(10,27,66,0.08)]"
              >
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#EAEDF5]">
                    {item.imageSrc && (
                      <img
                        src={item.imageSrc}
                        alt={t(item.imageCaption, currentLang)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                    <span className="absolute bottom-2.5 left-3.5 text-2xl font-black text-[#FFF033] font-mono tabular-nums leading-none drop-shadow">
                      {item.year}
                    </span>
                  </div>

                  <div className="p-4 sm:p-5 space-y-1.5">
                    <h3 className="text-base font-black text-[#0A1B42] group-hover:text-[#073997] font-marathi leading-snug line-clamp-2 min-h-[2.75rem] transition-colors">
                      {t(item.title, currentLang)}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#526075] leading-relaxed line-clamp-2 min-h-[2.5rem]">
                      {t(item.summary, currentLang)}
                    </p>
                  </div>
                </div>

                <div className="px-4 sm:px-5 py-3 border-t border-[#E2E8F0] bg-[#FCFBF8] flex items-center justify-between text-[11px] font-bold text-[#073997]">
                  <span className="text-[10px] font-medium text-[#64748B]">
                    {item.exactDate || item.year} · {item.sourceIds.length}{' '}
                    {currentLang === 'mr' ? 'संदर्भ' : 'Sources'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0A1B42]">
                    <span>{currentLang === 'mr' ? 'तपशील' : 'Inspect'}</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <div className="bva-section-divider" aria-hidden="true" />

      {/* 6. EDUCATION & KALA-KRIDA — MAJOR OVERHAUL: Motion Graphics + Richer Information + Light-Canvas Kshitij Dada Aligned Top & Bottom */}
      <section id="home-work" className="bva-section scroll-mt-24 bg-white/84 backdrop-blur-[2px]">
        <AmbientMotionBackdrop variant="sports" />
        <div className="bva-container relative z-10 space-y-6">
          <SectionHeader
            eyebrow={
              currentLang === 'mr'
                ? 'युवा, शिक्षण व क्रीडा सशक्तीकरण · वसई–विरार'
                : currentLang === 'hi'
                ? 'युवा, शिक्षा एवं क्रीडा सशक्तिकरण · वसई–विरार'
                : 'YOUTH, EDUCATION & SPORTS · VASAI–VIRAR'
            }
            title={
              currentLang === 'mr'
                ? 'शिक्षण व कला-क्रीडा'
                : currentLang === 'hi'
                ? 'शिक्षा एवं कला-क्रीडा'
                : 'Education & Kala-Krida'
            }
            summary={
              currentLang === 'mr'
                ? '३५+ वर्षांचा वसई कला-क्रीडा महोत्सव, मीरा रोड–डहाणू पट्ट्यातील स्थानिक उच्च शिक्षण संधी, ऑलिम्पिक दर्जाचा IAAF ४०० मी. सिंथेटिक ट्रॅक व १२ महापालिका क्रीडा मैदानांचा सविस्तर व गतिमान आढावा.'
                : currentLang === 'hi'
                ? '35+ वर्षों का वसई कला-क्रीडा महोत्सव, स्थानीय उच्च शिक्षा अवसर, ओलंपिक मानक IAAF 400 मी. सिंथेटिक ट्रैक और 12 नगर निगम खेल मैदानों का संपूर्ण गतिमान विवरण।'
                : 'Explore 35+ years of the Vasai Kala-Krida festival, nearby colleges for local students, the 400m Olympic-style running track plan, and 12 city sports grounds.'
            }
          >
            {WORK_CATEGORIES.map((cat) => {
              const isSelected = cat.id === activeWorkCategory.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveWorkId(cat.id)}
                  aria-pressed={isSelected}
                  className={`px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-extrabold font-marathi transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFF033] text-[#0A1B42] border-2 border-[#0A1B42] shadow-sm'
                      : 'bg-[#FAF9F5] border border-[#E2E8F0] text-[#0A1B42] hover:border-[#0A1B42]'
                  }`}
                >
                  {t(cat.title, currentLang)}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onNavigate('work', activeWorkCategory.id, 'home-work')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-white border border-[#0A1B42]/20 hover:border-[#0A1B42] text-xs font-extrabold uppercase tracking-wider text-[#073997] hover:text-[#0A1B42] cursor-pointer transition-colors"
            >
              <span>
                {currentLang === 'mr'
                  ? 'संपूर्ण पृष्ठ'
                  : currentLang === 'hi'
                  ? 'संपूर्ण पृष्ठ'
                  : 'Full Page'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </SectionHeader>

          {/* KINETIC MOTION GRAPHICS TELEMETRY STRIP (4 Animated Youth/Sports/Education Metric Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {youthTelemetry.map((metric, idx) => {
              const Icon = metric.icon;
              return (
                <motion.div
                  key={metric.value}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
                  className="h-full rounded-2xl bg-[#FAF9F5] border border-[#E2E8F0] hover:border-[#0A1B42]/45 p-4 sm:p-5 flex flex-col justify-between gap-3 transition-all shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#FFF033] ring-1 ring-[#0A1B42]/25 text-[#0A1B42] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xl sm:text-2xl font-black text-[#0A1B42] font-display tabular-nums leading-none">
                      {metric.value}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-extrabold text-[#0A1B42] font-marathi leading-snug">
                      {t(metric.label, currentLang)}
                    </p>
                    <p className="text-[11px] text-[#526075] leading-snug">
                      {t(metric.sub, currentLang)}
                    </p>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${metric.pct}%` }}
                      viewport={{ once: false, amount: 0.25 }}
                      transition={{ duration: 0.9, delay: idx * 0.08, ease: EASE_OUT_EXPO }}
                      className="h-full rounded-full bg-gradient-to-r from-[#0A1B42] via-[#073997] to-[#D4A000]"
                    />
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* MAIN 12-COL EQUAL-HEIGHT LEVELED SPLIT (Flush Top & Bottom Alignment — Zero Lopsided Void!) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-stretch">
            {/* LEFT 7 COLS: Proportionate Framed Poster + Symmetrical 2x2 Documented Highlights */}
            <motion.div
              key={activeWorkCategory.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, ease: EASE_OUT_EXPO }}
              className="lg:col-span-7 h-full flex flex-col justify-between gap-4"
            >
              <figure className="relative rounded-3xl overflow-hidden border border-[#E2E8F0] bg-[#FAF9F5] shadow-sm flex flex-col">
                {/* Clean Header Strip */}
                <div className="px-4 py-2.5 bg-white border-b border-[#E2E8F0] flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#073997] font-display">
                    <span className="w-2 h-2 rounded-full bg-[#FFF033] ring-2 ring-[#0A1B42]" />
                    <span>{t(activeWorkCategory.title, currentLang)}</span>
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[#526075] uppercase tabular-nums">
                    {activeWorkCategory.highlights.length}{' '}
                    {currentLang === 'mr' ? 'प्रमाणित नोंदी' : 'Documented Records'}
                  </span>
                </div>

                {activeWorkCategory.imageSrc && (
                  <div
                    className={`w-full overflow-hidden flex items-center justify-center ${
                      activeWorkCategory.id === 'sports'
                        ? 'bg-gradient-to-b from-[#FAF9F5] to-[#F3EFE2] p-3 sm:p-4'
                        : 'aspect-[16/9] bg-[#EAEDF5]'
                    }`}
                  >
                    <img
                      src={activeWorkCategory.imageSrc}
                      data-testid={
                        activeWorkCategory.id === 'sports'
                          ? 'sports-complex-poster'
                          : 'education-campus-photo'
                      }
                      alt={t(activeWorkCategory.imageCaption, currentLang)}
                      className={
                        activeWorkCategory.id === 'sports'
                          ? 'w-auto max-w-full max-h-[420px] sm:max-h-[445px] object-contain mx-auto rounded-xl shadow-xs block'
                          : 'w-full h-full object-cover'
                      }
                    />
                  </div>
                )}

                <figcaption className="px-4 py-3 bg-white border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs text-[#1E293B] font-semibold leading-snug">
                    {t(activeWorkCategory.imageCaption, currentLang)}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('work', activeWorkCategory.id, 'home-work')}
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#073997] hover:text-[#0A1B42] shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    <span>{currentLang === 'mr' ? 'सविस्तर पहा' : 'View Details'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </figcaption>
              </figure>

              {/* Symmetrical 2x2 Grid of 4 Documented Highlights (Leveled Equal-Height Cards) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1 items-stretch">
                {activeWorkCategory.highlights.map((hl, idx) => (
                  <motion.article
                    key={hl.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: false, amount: 0.2 }}
                    transition={{ duration: 0.42, delay: idx * 0.05, ease: EASE_OUT_EXPO }}
                    className="h-full rounded-2xl border border-[#E2E8F0] bg-[#FAF9F5] hover:bg-white p-4 flex flex-col justify-between gap-2.5 hover:border-[#0A1B42]/50 hover:shadow-sm transition-all"
                  >
                    <div className="space-y-1.5">
                      <EditorialAttributionLine status={hl.contentStatus} lang={currentLang} />
                      <h4 className="text-sm font-black text-[#0A1B42] font-marathi leading-snug">
                        {t(hl.title, currentLang)}
                      </h4>
                      <p className="text-xs text-[#475569] leading-relaxed">
                        {t(hl.description, currentLang)}
                      </p>
                    </div>
                    <p className="text-[11px] font-semibold text-[#64748B] pt-2 border-t border-[#E2E8F0]">
                      {t(hl.organizer, currentLang)}
                    </p>
                  </motion.article>
                ))}
              </div>
            </motion.div>

            {/* RIGHT 5 COLS: STICKY STAY-AND-SCROLL STAR SECTION — Pins Smoothly on Both Mobile & Desktop */}
            <div
              ref={kshitijTrackRef}
              data-kshitij-track="true"
              className="lg:col-span-5 relative min-h-[1320px] sm:min-h-[1260px] lg:min-h-[1080px]"
            >
              <aside
                data-testid="kshitij-dada-side-panel"
                className="w-full sticky top-[74px] sm:top-[84px] lg:top-[100px] z-20 rounded-3xl overflow-hidden bg-gradient-to-b from-[#3A0C18] via-[#2B0711] to-[#1D040B] text-white border-2 border-[#D8AD58] shadow-[0_26px_64px_rgba(56,12,22,0.34),0_0_0_1px_rgba(255,215,122,0.35)] flex flex-col justify-between gap-2 sm:gap-2.5 p-3.5 sm:p-5"
              >
                {/* Animated Metallic Gold Crown Accent Bar + Kinetic Shimmer */}
                <div
                  aria-hidden="true"
                  className="absolute top-0 inset-x-0 h-[4px] bg-gradient-to-r from-[#8C4C0E] via-[#FFF033] via-50% to-[#8C4C0E] overflow-hidden"
                >
                  <div className="bva-star-shimmer w-1/3 h-full bg-gradient-to-r from-transparent via-white/90 to-transparent" />
                </div>

                {/* Subtle Golden Corner Halo Motion Graphics */}
                <div
                  aria-hidden="true"
                  className="bva-halo-breathe pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[340px] h-[220px] rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255, 215, 122, 0.24) 0%, rgba(216, 173, 88, 0.08) 52%, transparent 74%)'
                  }}
                />

                {/* Top Cluster: Royal Header + Youth Taglines */}
                <div className="relative z-20 space-y-2 sm:space-y-2.5">
                  <div className="text-center space-y-1 pt-0.5">
                    <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#4E1322]/90 border border-[#FFD77A]/70 shadow-[0_0_18px_rgba(255,215,122,0.22)]">
                      <Sparkles className="w-3 h-3 text-[#FFD77A]" />
                      <p className="text-[11px] font-black tracking-wide text-[#FFE99E] font-marathi">
                        {currentLang === 'en'
                          ? 'Aaple Dada · Youth Leadership'
                          : currentLang === 'hi'
                          ? 'आपले दादा · युवा नेतृत्व'
                          : 'आपले दादा · युवा नेतृत्व'}
                      </p>
                    </div>
                    <h3 className="text-lg sm:text-[24px] font-black text-white font-marathi tracking-normal leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
                      {currentLang === 'en'
                        ? 'Kshitij Thakur (Dada)'
                        : currentLang === 'hi'
                        ? 'क्षितिज ठाकुर (दादा)'
                        : 'क्षितिज ठाकूर (दादा)'}
                    </h3>
                    <div className="w-20 h-[2px] bg-gradient-to-r from-transparent via-[#FFD77A] to-transparent mx-auto rounded-full" />
                  </div>

                  {/* Flanking Single-Language Youth Taglines with Hover Motion */}
                  <div className="w-full grid grid-cols-2 gap-1.5 sm:gap-2">
                    <motion.div
                      whileHover={{ y: -2 }}
                      className="rounded-xl bg-[#4A1220] border border-[#FFD77A]/40 px-2 py-1 sm:px-2.5 sm:py-1.5 text-center shadow-2xs flex items-center justify-center"
                    >
                      <p className="text-[10.5px] sm:text-xs font-black text-[#FFE99E] font-marathi leading-snug">
                        {currentLang === 'en'
                          ? 'Yuva Neta · Voice of Youth'
                          : currentLang === 'hi'
                          ? 'युवा नेता · युवाओं की आवाज़'
                          : 'युवा नेते · युवकांचा नेता'}
                      </p>
                    </motion.div>

                    <motion.div
                      whileHover={{ y: -2 }}
                      className="rounded-xl bg-[#4A1220] border border-[#FFD77A]/40 px-2 py-1 sm:px-2.5 sm:py-1.5 text-center shadow-2xs flex items-center justify-center"
                    >
                      <p className="text-[10.5px] sm:text-xs font-black text-white font-marathi leading-snug">
                        {currentLang === 'en'
                          ? 'Working Every Day for Youth'
                          : currentLang === 'hi'
                          ? 'युवाओं के लिए कार्यरत नेता'
                          : 'युवांसाठी काम करणारा नेता'}
                      </p>
                    </motion.div>
                  </div>
                </div>

                {/* CENTERED CINEMATIC 3D MULTILINGUAL PODIUM STAGE — Compact Height so Entire Sticky Card Fits & Pins Smoothly */}
                <div className="relative z-10 w-full">
                  <KshitijPodium3DShowcase
                    currentLang={currentLang}
                    scrollTrackRef={kshitijTrackRef}
                  />
                </div>

                {/* BOTTOM TEXT CONTAINER (Solid Deep Royal Navy — Zero Glassmorphism Over WebGL) */}
                <div
                  data-testid="kshitij-text-glass-container"
                  className="sticky top-[100px] z-20 rounded-2xl bg-[#0A1B42] border border-[#FFD77A]/40 p-3.5 space-y-2.5 text-center shadow-[0_10px_28px_rgba(10,27,66,0.35)]"
                >
                  <p className="text-[13px] sm:text-sm font-extrabold text-[#FFE99E] font-marathi leading-snug">
                    {currentLang === 'en'
                      ? 'Aaple Dada — Always Standing With Students, Athletes & Youth'
                      : currentLang === 'hi'
                      ? 'आपले दादा — शिक्षा, कला-क्रीडा और युवा सशक्तिकरण के प्रेरक नेतृत्व'
                      : 'आपले दादा — शिक्षण, कला-क्रीडा व युवा प्रगतीसाठी अहोरात्र कार्यरत नेतृत्व!'}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#F5DFC4]/90 font-marathi leading-relaxed">
                    {currentLang === 'en'
                      ? 'Former 3-term MLA (132-Nalasopara, 2009–2024) · Strong voice for local sports, colleges, and youth opportunities.'
                      : currentLang === 'hi'
                      ? 'पूर्व तीन बार विधायक (132-नालासोपारा, 2009–2024) · युवाओं के खेल, शिक्षा व संवाद का सशक्त नेतृत्व।'
                      : 'माजी तीनवेळा आमदार (१३२-नालासोपारा, २००९–२०२४) · तरुणाईचे प्रश्न, क्रीडा व शिक्षणाचा खंबीर आधार.'}
                  </p>

                  {/* Highlighted Verified Youth Impact Row */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      {
                        k: currentLang === 'mr' ? '३ वेळा' : currentLang === 'hi' ? '3 बार' : '3 Terms',
                        v: currentLang === 'mr' ? 'आमदार (०९–२४)' : currentLang === 'hi' ? 'विधायक (09–24)' : 'MLA (09–24)'
                      },
                      {
                        k: '132',
                        v: currentLang === 'mr' ? 'नालासोपारा' : currentLang === 'hi' ? 'नालासोपारा' : 'Nalasopara'
                      },
                      {
                        k: currentLang === 'mr' ? 'युवा' : currentLang === 'hi' ? 'युवा' : 'Youth',
                        v: currentLang === 'mr' ? 'कला-क्रीडा आधार' : currentLang === 'hi' ? 'क्रीडा-शिक्षा' : 'Sports Support'
                      }
                    ].map((item) => (
                      <motion.div
                        key={item.k}
                        whileHover={{ y: -2, scale: 1.02 }}
                        className="rounded-xl bg-[#132959] border border-[#FFD77A]/40 py-1.5 px-1.5"
                      >
                        <p className="text-xs sm:text-sm font-black text-[#FFD77A] font-display">{item.k}</p>
                        <p className="text-[10px] font-semibold text-[#F5DFC4] font-marathi truncate">
                          {item.v}
                        </p>
                      </motion.div>
                    ))}
                  </div>

                  <div className="pt-0.5 flex justify-center">
                    <button
                      type="button"
                      data-testid="open-kshitij-dossier-btn"
                      onClick={() => onNavigate('leadership', 'kshitij-thakur', 'home-work')}
                      className="relative overflow-hidden w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#FFE169] via-[#FFD038] to-[#E5A919] hover:from-[#FFF033] hover:to-[#F2B71D] text-[#2B0711] border border-[#FFF5C0] text-xs font-black uppercase tracking-wider cursor-pointer transition-all shadow-[0_10px_26px_rgba(255,215,122,0.3)] group"
                    >
                      <span
                        aria-hidden="true"
                        className="bva-star-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                      />
                      <Users className="w-4 h-4 relative z-10" />
                      <span className="relative z-10">
                        {currentLang === 'mr'
                          ? 'क्षितिज दादा संपूर्ण चरित्र पहा'
                          : currentLang === 'hi'
                          ? 'क्षितिज दादा संपूर्ण परिचय'
                          : 'Read Kshitij Dada Full Profile'}
                      </span>
                      <ArrowRight className="w-4 h-4 relative z-10 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </aside>
            </div>
          </div>

          {/* 3-COLUMN EQUAL-HEIGHT YOUTH ECOSYSTEM STRIP */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch pt-1">
            {youthPillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.title.en}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.07, ease: EASE_OUT_EXPO }}
                  className="h-full rounded-2xl bg-[#FAF9F5] border border-[#E2E8F0] p-5 flex flex-col justify-between gap-3 hover:border-[#0A1B42]/45 hover:bg-white transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-10 h-10 rounded-xl bg-[#FFF033] ring-1 ring-[#0A1B42]/25 text-[#0A1B42] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-mono font-bold text-[#073997] bg-white px-2.5 py-1 rounded-lg border border-[#E2E8F0]">
                        {pillar.stat}
                      </span>
                    </div>
                    <h3 className="text-base font-black text-[#0A1B42] font-marathi">
                      {t(pillar.title, currentLang)}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                      {t(pillar.detail, currentLang)}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* UPGRADED LIGHT-CANVAS VVCMC MUNICIPAL SPORTS MOTION GRAPHIC SHOWCASE (ZERO Blue Background!) */}
          {activeWorkCategory.separateMunicipalBox && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.18 }}
              transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
              className="rounded-3xl bg-[#FAF9F5] text-[#0A1B42] border border-[#0A1B42]/16 overflow-hidden shadow-[0_14px_36px_rgba(10,27,66,0.06)]"
            >
              <div
                aria-hidden="true"
                className="h-[3px] w-full bg-gradient-to-r from-[#0A1B42] via-[#FFF033] to-[#0A1B42]"
              />
              <div className="p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
                {/* Left 7 Cols: Animated Progress Gauge + Tiered Incentive Motion Bars */}
                <div className="lg:col-span-7 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#073997] font-display">
                      <Trophy className="w-3.5 h-3.5 text-[#D4A000]" />
                      <span>{t(activeWorkCategory.separateMunicipalBox.authority, currentLang)}</span>
                    </div>
                    <h4 className="text-xl sm:text-2xl font-black font-marathi leading-snug text-[#0A1B42]">
                      {t(activeWorkCategory.separateMunicipalBox.title, currentLang)}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                      {t(activeWorkCategory.separateMunicipalBox.summary, currentLang)}
                    </p>
                  </div>

                  {/* Animated Motion Graphics: Circular 8/12 Progress Ring + Tiered ₹5K-₹40L Bars */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center rounded-2xl bg-white border border-[#E2E8F0] p-4 sm:p-5">
                    {/* Animated SVG Ring Gauge */}
                    <div className="sm:col-span-5 flex items-center gap-4">
                      <div className="relative w-24 h-24 shrink-0">
                        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                          <circle
                            cx="50"
                            cy="50"
                            r="40"
                            fill="none"
                            stroke="#E2E8F0"
                            strokeWidth="10"
                          />
                          <motion.circle
                            cx="50"
                            cy="50"
                            r="40"
                            fill="none"
                            stroke="#0A1B42"
                            strokeWidth="10"
                            strokeLinecap="round"
                            strokeDasharray="251.2"
                            initial={{ strokeDashoffset: 251.2 }}
                            whileInView={{ strokeDashoffset: 251.2 * (1 - 8 / 12) }}
                            viewport={{ once: false, amount: 0.3 }}
                            transition={{ duration: 1.0, ease: EASE_OUT_EXPO }}
                          />
                          <circle
                            cx="50"
                            cy="50"
                            r="31"
                            fill="none"
                            stroke="#D4A000"
                            strokeWidth="2"
                            strokeDasharray="4 5"
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-lg font-black text-[#0A1B42] font-display tabular-nums leading-none">
                            8/12
                          </span>
                          <span className="text-[9px] font-mono font-bold text-[#073997] mt-0.5">
                            66.7%
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-extrabold text-[#0A1B42] font-marathi">
                          {currentLang === 'mr' ? 'मनपा मैदाने प्रगती' : 'Municipal Grounds'}
                        </p>
                        <p className="text-[11px] text-[#475569]">
                          <strong className="text-[#0A1B42]">8</strong>{' '}
                          {currentLang === 'mr' ? 'विकसित' : 'Developed'} ·{' '}
                          <strong className="text-[#9B7400]">4</strong>{' '}
                          {currentLang === 'mr' ? 'प्रगतीपथावर' : 'In Progress'}
                        </p>
                      </div>
                    </div>

                    {/* Animated Athlete Incentive Tier Bars */}
                    <div className="sm:col-span-7 space-y-2 border-t sm:border-t-0 sm:border-l border-[#E2E8F0] pt-3 sm:pt-0 sm:pl-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#073997] font-display">
                        {currentLang === 'mr'
                          ? 'खेळाडू प्रोत्साहन श्रेणी (₹5K – ₹40L)'
                          : 'Athlete Incentive Tiers (₹5K – ₹40L)'}
                      </p>
                      {incentiveTiers.map((tier, tIdx) => (
                        <div key={tier.range} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[#334155] font-marathi">
                              {t(tier.label, currentLang)}
                            </span>
                            <span className="font-mono font-extrabold text-[#0A1B42] tabular-nums">
                              {tier.range}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              whileInView={{ width: `${tier.pct}%` }}
                              viewport={{ once: false, amount: 0.3 }}
                              transition={{ duration: 0.85, delay: tIdx * 0.08, ease: EASE_OUT_EXPO }}
                              className="h-full rounded-full bg-gradient-to-r from-[#0A1B42] to-[#D4A000]"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right 5 Cols: Equal-Height Conceptual Illustration + 4 Stat Chips */}
                <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                  {activeWorkCategory.separateMunicipalBox.imageSrc && (
                    <figure className="rounded-2xl overflow-hidden border border-[#E2E8F0] bg-white flex-1 flex flex-col justify-between">
                      <img
                        src={activeWorkCategory.separateMunicipalBox.imageSrc}
                        alt={
                          activeWorkCategory.separateMunicipalBox.imageCaption
                            ? t(activeWorkCategory.separateMunicipalBox.imageCaption, currentLang)
                            : t(activeWorkCategory.separateMunicipalBox.title, currentLang)
                        }
                        className="w-full aspect-[16/10] object-cover"
                        loading="lazy"
                      />
                      <figcaption className="px-4 py-2.5 text-[11px] font-medium text-[#526075] border-t border-[#E2E8F0]">
                        {conceptualTag} · VVCMC Sports Department
                      </figcaption>
                    </figure>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
                    {activeWorkCategory.separateMunicipalBox.metrics.map((m, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-white border border-[#E2E8F0] px-3 py-2.5 text-center"
                      >
                        <p className="text-base sm:text-lg font-black text-[#0A1B42] font-display tabular-nums">
                          {m.value}
                        </p>
                        <p className="text-[10px] font-semibold text-[#526075] leading-tight mt-0.5">
                          {t(m.label, currentLang)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </section>

      <div className="bva-section-divider" aria-hidden="true" />

      {/* 7. DEVELOPMENT — Centered Animated Header + Light Surya 403 MLD Bar + Equal-Height Cards */}
      <section id="home-development" className="bva-section scroll-mt-24 bg-[#FAF9F5]/84 backdrop-blur-[2px]">
        <AmbientMotionBackdrop variant="warm" />
        <div className="bva-container relative z-10 space-y-5">
          <SectionHeader
            eyebrow={
              currentLang === 'mr'
                ? `वसई–विरार पायाभूत विकास · ${DEVELOPMENT_PROJECTS.length} प्रकल्प`
                : currentLang === 'hi'
                ? `वसई–विरार बुनियादी ढांचा विकास · ${DEVELOPMENT_PROJECTS.length} परियोजनाएं`
                : `INFRASTRUCTURE & CIVIC DEVELOPMENT · ${DEVELOPMENT_PROJECTS.length} PROJECTS`
            }
            title={
              currentLang === 'mr'
                ? 'पाणीपुरवठा, महामार्ग, रुग्णालये व नागरी विकास'
                : currentLang === 'hi'
                ? 'जलापूर्ति, राजमार्ग, अस्पताल एवं शहरी विकास'
                : 'Drinking Water, Roads, Hospitals & City Projects'
            }
            summary={
              currentLang === 'mr'
                ? 'MMRDA ४०३ MLD सूर्य प्रादेशिक पाणीपुरवठा योजना, मुख्य रस्ते, नागरी आरोग्य सुविधा आणि पायाभूत प्रकल्पांचा प्राधिकरण-निहाय प्रमाणित आढावा व प्रमुख वृत्तवाहिन्यांच्या बातम्या.'
                : currentLang === 'hi'
                ? 'MMRDA 403 MLD सूर्य क्षेत्रीय जलापूर्ति योजना, प्रमुख राजमार्ग, स्वास्थ्य एवं शहरी विकास कार्यों का प्रमाणित विवरण और प्रमुख समाचार लिंक्स।'
                : 'See key development projects across Vasai–Virar — including the 403 MLD Surya Water Supply Scheme, roads, hospitals, and parks — with direct links to real news reports.'
            }
          >
            <button
              type="button"
              onClick={() => onNavigate('development', 'surya-water-supply', 'home-development')}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] border border-[#0A1B42]/25 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
            >
              <Droplets className="w-4 h-4 text-[#0A1B42]" />
              <span>{currentLang === 'mr' ? 'सूर्य पाणीप्रकल्प आढावा' : currentLang === 'hi' ? 'सूर्य जल परियोजना' : 'Surya Water Details'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('development', undefined, 'home-development')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-[#FAF9F5] border border-[#0A1B42]/20 text-xs font-extrabold uppercase tracking-wider text-[#0A1B42] cursor-pointer transition-colors"
            >
              <span>
                {currentLang === 'mr'
                  ? `सर्व ${DEVELOPMENT_PROJECTS.length} प्रकल्प पहा`
                  : currentLang === 'hi'
                  ? `सभी ${DEVELOPMENT_PROJECTS.length} परियोजनाएँ देखें`
                  : `View All ${DEVELOPMENT_PROJECTS.length} Projects`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </SectionHeader>

          {/* Light-Canvas Architectural Surya 403 MLD Allocation Bar (ZERO Blue Background!) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
            className="rounded-3xl bg-white text-[#0A1B42] p-5 sm:p-6 border border-[#0A1B42]/16 shadow-xs space-y-4"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#073997] font-display">
                  MMRDA SURYA REGIONAL WATER SUPPLY · VERIFIED 403 MLD ALLOCATION
                </p>
                <p className="text-lg sm:text-xl font-black mt-0.5 font-marathi text-[#0A1B42]">
                  {SURYA_ALLOCATION_DATA.vvcmcMld} MLD (VVCMC) + {SURYA_ALLOCATION_DATA.mbmcMld}{' '}
                  MLD (MBMC) + {SURYA_ALLOCATION_DATA.enRouteVillagesMld} MLD (44 Villages) ={' '}
                  <span className="text-[#073997] underline decoration-[#FFF033] decoration-4">
                    {SURYA_ALLOCATION_DATA.totalMld} MLD
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-mono font-bold text-[#334155]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#0A1B42]" />
                  VVCMC {suryaVvcmcPct}%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#073997]" />
                  MBMC {suryaMbmcPct}%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#D4A000]" />
                  Villages {suryaVillagesPct}%
                </span>
              </div>
            </div>

            <div className="w-full h-3.5 rounded-full bg-[#EAEDF5] overflow-hidden flex p-0.5 gap-0.5">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${suryaVvcmcPct}%` }}
                viewport={{ once: false, amount: 0.3 }}
                transition={{ duration: 0.85, ease: EASE_OUT_EXPO }}
                className="bg-[#0A1B42] h-full rounded-l-full"
              />
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${suryaMbmcPct}%` }}
                viewport={{ once: false, amount: 0.3 }}
                transition={{ duration: 0.85, delay: 0.12, ease: EASE_OUT_EXPO }}
                className="bg-[#073997] h-full"
              />
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${suryaVillagesPct}%` }}
                viewport={{ once: false, amount: 0.3 }}
                transition={{ duration: 0.85, delay: 0.24, ease: EASE_OUT_EXPO }}
                className="bg-[#D4A000] h-full rounded-r-full"
              />
            </div>
          </motion.div>

          {/* Featured Hero Project 01 (Surya Regional Water Supply — Space-Optimized, Zero Dead Void, With Live Verified News Links!) */}
          <div className="space-y-5">
            {DEVELOPMENT_PROJECTS[0] && (
              <motion.div
                data-testid="home-surya-featured-card"
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.16 }}
                transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
                className="group w-full text-left rounded-3xl overflow-hidden border border-[#E2E8F0] hover:border-[#0A1B42]/55 bg-white shadow-xs hover:shadow-[0_18px_40px_rgba(10,27,66,0.09)] transition-all duration-300 grid grid-cols-1 lg:grid-cols-12 items-stretch"
              >
                {/* Left 5 Cols: Surya Visual Plate */}
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('development', DEVELOPMENT_PROJECTS[0].id, 'home-development')
                  }
                  className="lg:col-span-5 relative overflow-hidden bg-[#FAF9F5] flex items-center justify-center p-3 sm:p-4 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] cursor-pointer"
                  aria-label={t(DEVELOPMENT_PROJECTS[0].title, currentLang)}
                >
                  {DEVELOPMENT_PROJECTS[0].imageSrc && (
                    <img
                      src={DEVELOPMENT_PROJECTS[0].imageSrc}
                      data-testid="home-surya-project-image"
                      alt={t(DEVELOPMENT_PROJECTS[0].imageCaption, currentLang)}
                      className="w-full max-w-[440px] h-auto object-contain rounded-2xl group-hover:scale-[1.02] transition-transform duration-500"
                      loading="lazy"
                    />
                  )}
                </button>

                {/* Right 7 Cols: Rich Structured Details + 3-Part Water Share + Phase Milestones + Verified News Channel Links */}
                <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#073997]">
                        01 · {t(DEVELOPMENT_PROJECTS[0].sectorLabel, currentLang)}
                      </span>
                      <ProjectStatusTag
                        status={DEVELOPMENT_PROJECTS[0].projectStatus}
                        lang={currentLang}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onNavigate('development', DEVELOPMENT_PROJECTS[0].id, 'home-development')
                      }
                      className="text-left cursor-pointer block"
                    >
                      <h3 className="text-xl sm:text-2xl font-black text-[#0A1B42] hover:text-[#073997] font-marathi leading-snug transition-colors">
                        {t(DEVELOPMENT_PROJECTS[0].title, currentLang)}
                      </h3>
                    </button>

                    <p className="bva-body-text">
                      {t(DEVELOPMENT_PROJECTS[0].shortSummary, currentLang)}
                    </p>

                    {/* 3-Box Water Share Breakdown — Stacks Cleanly Below 380px */}
                    <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2.5">
                      {[
                        {
                          val: `${SURYA_ALLOCATION_DATA.vvcmcMld} MLD`,
                          lbl:
                            currentLang === 'mr'
                              ? 'वसई–विरार (VVCMC)'
                              : currentLang === 'hi'
                              ? 'वसई–विरार (VVCMC)'
                              : 'Vasai–Virar (VVCMC)',
                          sub: `${suryaVvcmcPct}%`
                        },
                        {
                          val: `${SURYA_ALLOCATION_DATA.mbmcMld} MLD`,
                          lbl:
                            currentLang === 'mr'
                              ? 'मीरा–भाईंदर (MBMC)'
                              : currentLang === 'hi'
                              ? 'मीरा–भाईंदर (MBMC)'
                              : 'Mira–Bhayandar',
                          sub: `${suryaMbmcPct}%`
                        },
                        {
                          val: `${SURYA_ALLOCATION_DATA.enRouteVillagesMld} MLD`,
                          lbl:
                            currentLang === 'mr'
                              ? 'पालघर ४४ गावे'
                              : currentLang === 'hi'
                              ? 'पालघर 44 गांव'
                              : '44 Palghar Villages',
                          sub: `${suryaVillagesPct}%`
                        }
                      ].map((box) => (
                        <div
                          key={box.val}
                          className="rounded-xl bg-[#FAF9F5] border border-[#E2E8F0] px-3 py-2.5"
                        >
                          <div className="flex items-baseline justify-between gap-1">
                            <p className="text-sm sm:text-base font-black text-[#0A1B42] font-display tabular-nums">
                              {box.val}
                            </p>
                            <span className="text-[10px] font-mono font-bold text-[#073997]">
                              {box.sub}
                            </span>
                          </div>
                          <p className="text-[11px] font-semibold text-[#526075] font-marathi mt-0.5 leading-tight">
                            {box.lbl}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Phase I & Phase II Live Status Strip */}
                    <div className="rounded-xl bg-[#FEFCE8]/75 border border-[#D4A000]/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#0A1B42]">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <Clock className="w-3.5 h-3.5 text-[#9B7400] shrink-0" />
                        <span>
                          {currentLang === 'mr'
                            ? 'टप्पा १ सुरू: १५ नोव्हें. २०२३ (~१४ लाख नागरिक)'
                            : currentLang === 'hi'
                            ? 'चरण 1 शुरू: 15 नवंबर 2023 (~14 लाख नागरिक)'
                            : 'Phase I Live: Nov 2023 (~14 Lakh People)'}
                        </span>
                      </span>
                      <span className="text-[11px] font-mono font-bold text-[#073997]">
                        {currentLang === 'mr'
                          ? 'टप्पा २ लक्ष्य: डिसें. २०२६'
                          : currentLang === 'hi'
                          ? 'चरण 2 लक्ष्य: दिसं. 2026'
                          : 'Phase II Target: Dec 2026'}
                      </span>
                    </div>

                    {/* Direct Verified News Channel Links */}
                    {DEVELOPMENT_PROJECTS[0].newsLinks && DEVELOPMENT_PROJECTS[0].newsLinks.length > 0 && (
                      <div className="space-y-2 pt-0.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#073997]">
                          <Newspaper className="w-3.5 h-3.5" />
                          <span>
                            {currentLang === 'mr'
                              ? 'प्रमुख वृत्तवाहिनी बातम्या'
                              : currentLang === 'hi'
                              ? 'प्रमुख समाचार रिपोर्ट्स'
                              : 'News Channel Coverage'}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {DEVELOPMENT_PROJECTS[0].newsLinks.slice(0, 2).map((news, nIdx) => (
                            <a
                              key={`surya-news-${nIdx}`}
                              href={news.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-start justify-between gap-2 rounded-xl bg-[#FAF9F5] hover:bg-[#FEFCE8] border border-[#E2E8F0] hover:border-[#073997] px-3 py-2 transition-colors"
                            >
                              <div className="min-w-0">
                                <span className="inline-block text-[10px] font-extrabold uppercase tracking-wide text-[#073997]">
                                  {news.outlet}
                                  {news.publishedDate ? ` · ${news.publishedDate}` : ''}
                                </span>
                                <p className="text-xs font-bold text-[#0A1B42] font-marathi line-clamp-1">
                                  {t(news.headline, currentLang)}
                                </p>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-[#073997] shrink-0 mt-0.5" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#64748B] truncate">
                      {t(DEVELOPMENT_PROJECTS[0].implementingAuthority, currentLang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate('development', DEVELOPMENT_PROJECTS[0].id, 'home-development')
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] border border-[#0A1B42]/20 text-xs font-extrabold uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
                    >
                      <span>
                        {currentLang === 'mr'
                          ? 'पूर्ण प्रकल्प पहा'
                          : currentLang === 'hi'
                          ? 'पूरा विवरण देखें'
                          : 'View Full Project'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Equal-Height 3-Card Highlight Row WITH Clickable News Channel Links */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {featuredDevProjects.map((proj, idx) => (
                <motion.article
                  key={proj.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.16 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
                  className="group h-full text-left rounded-2xl bg-white border border-[#E2E8F0] overflow-hidden flex flex-col justify-between hover:border-[#0A1B42]/55 hover:shadow-[0_14px_34px_rgba(10,27,66,0.08)] hover:-translate-y-1 transition-all duration-300"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onNavigate('development', proj.id, 'home-development')}
                      className="w-full text-left cursor-pointer block"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#EAEDF5]">
                        {proj.imageSrc && (
                          <img
                            src={proj.imageSrc}
                            alt={t(proj.imageCaption, currentLang)}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                        )}
                      </div>

                      <div className="p-4 sm:p-5 pb-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#073997]">
                            0{idx + 2} · {t(proj.sectorLabel, currentLang)}
                          </span>
                          <ProjectStatusTag status={proj.projectStatus} lang={currentLang} />
                        </div>
                        <h3 className="text-base font-black text-[#0A1B42] group-hover:text-[#073997] font-marathi leading-snug line-clamp-2 min-h-[2.75rem] transition-colors">
                          {t(proj.title, currentLang)}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-[#526075] leading-relaxed line-clamp-2 min-h-[2.5rem]">
                          {t(proj.shortSummary, currentLang)}
                        </p>
                      </div>
                    </button>

                    {/* Compact Verified News Channel Links on Each Development Card */}
                    {proj.newsLinks && proj.newsLinks.length > 0 && (
                      <div className="px-4 sm:px-5 pb-3 flex flex-wrap gap-1.5">
                        {proj.newsLinks.slice(0, 2).map((news, nIdx) => (
                          <a
                            key={`${proj.id}-chip-${nIdx}`}
                            href={news.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF9F5] hover:bg-[#FFF033]/70 border border-[#E2E8F0] hover:border-[#0A1B42]/40 text-[10px] font-extrabold text-[#0A1B42] transition-colors"
                          >
                            <Newspaper className="w-3 h-3 text-[#073997]" />
                            <span>{news.outlet}</span>
                            <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('development', proj.id, 'home-development')}
                    className="w-full px-5 py-3 border-t border-[#E2E8F0] bg-[#FCFBF8] hover:bg-[#FEFCE8] flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#073997] cursor-pointer transition-colors"
                  >
                    <span className="text-[10px] font-medium text-[#64748B] truncate max-w-[68%] normal-case">
                      {t(proj.implementingAuthority, currentLang)}
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0 text-[#0A1B42]">
                      <span>{currentLang === 'mr' ? 'तपशील' : currentLang === 'hi' ? 'विवरण' : 'Details'}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </button>
                </motion.article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="bva-section-divider" aria-hidden="true" />

      {/* 8. ELECTIONS — LUMINOUS LIGHT CANVAS + STRICT TOP-TO-BOTTOM HIERARCHY: Eyebrow -> Title -> Summary -> Prominent 3D Whistle -> Election Results & Mandate Cards */}
      <section id="home-elections" className="bva-section scroll-mt-24 bg-white/95 text-[#0A1B42]">
        <AmbientMotionBackdrop variant="crisp" />
        <div className="bva-container relative z-10 space-y-8">
          {/* 1. Eyebrow, 2. Main Heading, 3. Supporting Description */}
          <SectionHeader
            eyebrow={
              currentLang === 'mr'
                ? 'लोकशाही जनादेश · निवडणूक चिन्ह: शिट्टी (3D)'
                : currentLang === 'hi'
                ? 'लोकतांत्रिक जनादेश · चुनाव चिन्ह: सीटी (3D)'
                : 'ELECTORAL MANDATE & PARTY SYMBOL · 3D WHISTLE'
            }
            title={
              currentLang === 'mr'
                ? 'वसई–विरार महापालिका व प्रादेशिक जनादेश'
                : currentLang === 'hi'
                ? 'वसई–विरार नगर निगम एवं क्षेत्रीय जनादेश'
                : 'Election Results & Our Whistle Symbol'
            }
            summary={
              currentLang === 'mr'
                ? 'शिट्टी (Whistle) या ओळख चिन्हावर लढवलेल्या सर्व प्रमुख महापालिका व प्रादेशिक निवडणुकांचा प्रमाणित आढावा. गडद पिवळ्या व गडद निळ्या किनारीच्या ३डी शिट्टीवर क्लिक करा किंवा फिरवून पहा.'
                : currentLang === 'hi'
                ? 'सीटी (Whistle) चुनाव चिन्ह के साथ वसई–विरार नगर निगम व क्षेत्रीय चुनावों का प्रमाणित अभिलेख। गहरे पीले रंग व नीली किनारी वाली 3D सीटी पर क्लिक करें या घुमाकर देखें।'
                : 'See BVA’s official election results under the Whistle symbol. Click the Dark Yellow 3D Whistle to celebrate or drag to rotate it.'
            }
            className="!pb-2"
          />

          {/* 4 & 5. Side-by-Side Levelled Row: Interactive 3D Whistle Stage + Verified Election Results Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left (5 cols): Prominent 3D Whistle Showcase — Top & Bottom Flush with Mandate Card */}
            <div
              data-testid="elections-whistle-stage"
              className="lg:col-span-5 h-full w-full rounded-3xl bg-gradient-to-b from-white via-[#FFFDF2] to-[#F7F3E3] border-2 border-[#0A1B42]/16 p-5 sm:p-7 relative flex flex-col items-center justify-between overflow-visible shadow-sm"
            >
              <div className="w-full flex items-center justify-between gap-2 text-[11px] font-mono font-bold text-[#0A1B42]/80">
                <span>
                  {currentLang === 'mr'
                    ? 'अधिकृत पक्ष चिन्ह: शिट्टी'
                    : currentLang === 'hi'
                    ? 'आधिकारिक चुनाव चिन्ह: सीटी'
                    : 'Official Party Symbol: Whistle'}
                </span>
                <span className="text-[#073997]">360° 3D</span>
              </div>

              <div className="relative w-full flex-1 flex items-center justify-center py-2">
                <div
                  aria-hidden="true"
                  className="bva-halo-breathe pointer-events-none absolute w-[220px] h-[220px] sm:w-[270px] sm:h-[270px] rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(212, 160, 0, 0.24) 0%, rgba(10, 27, 66, 0.07) 55%, transparent 74%)'
                  }}
                />
                <Suspense
                  fallback={
                    <div className="w-full h-[240px] flex items-center justify-center text-xs font-bold text-[#0A1B42]/70">
                      Loading 3D Whistle…
                    </div>
                  }
                >
                  <Whistle3DCanvas lang={currentLang} variant="about" />
                </Suspense>
              </div>

              <p className="relative z-10 text-[11px] sm:text-xs font-mono font-bold text-[#0A1B42]/85 text-center pt-2 border-t border-[#0A1B42]/10 w-full">
                {currentLang === 'mr'
                  ? '३डी शिट्टी फिरवा किंवा क्लिक करा · अधिकृत पक्ष चिन्ह: शिट्टी'
                  : currentLang === 'hi'
                  ? '3D सीटी घुमाएँ या क्लिक करें · आधिकारिक पक्ष चिन्ह: सीटी'
                  : 'Drag to inspect 360° or click to celebrate · Official Party Symbol: Whistle'}
              </p>
            </div>

            {/* Right (7 cols): Election Results Summary Card & Verified Seat Milestones */}
            <motion.div
              data-testid="elections-results-summary"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.15 }}
              transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
              className="lg:col-span-7 h-full w-full rounded-3xl bg-white border border-[#E2E8F0] p-5 sm:p-7 flex flex-col justify-between gap-5 shadow-xs"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-[11px] font-mono font-bold text-[#0A1B42]">
                    <Landmark className="w-3.5 h-3.5 text-[#073997] shrink-0" />
                    <span>ECI REGISTERED · 6 MARCH 2007 · SYMBOL: WHISTLE (शिट्टी)</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={jumpToNagarsevakRoster}
                  className="text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-[#073997] rounded-lg"
                >
                  <h3 className="text-xl sm:text-2xl xl:text-[28px] font-black text-[#0A1B42] group-hover:text-[#073997] font-marathi leading-snug transition-colors">
                    {currentLang === 'mr'
                      ? 'जानेवारी २०२६ VVCMC महापालिका निवडणुकीत ७१ / ११५ जागांसह निर्णायक बहुमत'
                      : currentLang === 'hi'
                      ? 'जनवरी 2026 VVCMC नगर निगम चुनाव में 71 / 115 सीटों के साथ निर्णायक बहुमत'
                      : 'Decisive 71 / 115 Seat Majority in the January 2026 VVCMC Municipal Election'}
                  </h3>
                </button>

                <p className="bva-body-text">
                  {currentLang === 'mr'
                    ? '२०१५ मधील १०६/११५ जागांचा ऐतिहासिक महापालिका जनादेश, २०१९ मधील तीन विधानसभा जागा आणि जानेवारी २०२६ मधील ७१/११५ जागांचे बहुमत—सर्व अधिकृत निवडणूक आयोगाच्या नोंदींसह संकलित.'
                    : currentLang === 'hi'
                    ? '2015 का 106/115 सीटों का नगर निगम जनादेश, 2019 की 3 विधानसभा सीटें और जनवरी 2026 का 71/115 बहुमत—सभी आधिकारिक निर्वाचन अभिलेखों सहित।'
                    : 'Verified municipal and assembly results from the 2015 VVCMC sweep (106/115), 2019 three-seat Assembly victory, through the January 2026 municipal majority (71/115).'}
                </p>

                {/* Verified Seat Milestone Strip — Stacks Cleanly Below 380px */}
                <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2.5 sm:gap-3.5 pt-1">
                  {[
                    {
                      yr: '2015 VVCMC',
                      seats: '106 / 115',
                      sub: currentLang === 'mr' ? 'ऐतिहासिक बहुमत' : currentLang === 'hi' ? 'ऐतिहासिक बहुमत' : 'Municipal Sweep',
                      isRosterJump: false
                    },
                    {
                      yr: '2019 Assembly',
                      seats: '3 / 3',
                      sub: currentLang === 'mr' ? 'वसई · नाला. · बोईसर' : currentLang === 'hi' ? 'वसई · नाला. · बोईसर' : 'Regional MLAs',
                      isRosterJump: false
                    },
                    {
                      yr: '2026 VVCMC',
                      seats: '71 / 115',
                      sub: currentLang === 'mr' ? '७० नगरसेवक पहा →' : currentLang === 'hi' ? '70 नगरसेवक देखें →' : 'View 70 Roster →',
                      isRosterJump: true
                    }
                  ].map((m) =>
                    m.isRosterJump ? (
                      <button
                        key={m.yr}
                        type="button"
                        data-testid="mandate-71-elections-tile"
                        onClick={jumpToNagarsevakRoster}
                        className="text-left rounded-xl bg-[#FEFCE8] hover:bg-[#FFF033]/75 border border-[#D4A000]/70 hover:border-[#0A1B42] px-3 sm:px-3.5 py-3 cursor-pointer transition-colors"
                      >
                        <p className="text-[10px] sm:text-[11px] font-mono font-bold uppercase text-[#073997]">
                          {m.yr}
                        </p>
                        <p className="text-base sm:text-xl font-black text-[#0A1B42] font-display tabular-nums leading-tight mt-0.5">
                          {m.seats}
                        </p>
                        <p className="text-[10.5px] sm:text-xs font-extrabold text-[#073997] font-marathi truncate mt-0.5">
                          {m.sub}
                        </p>
                      </button>
                    ) : (
                      <div
                        key={m.yr}
                        className="rounded-xl bg-[#FAF9F5] border border-[#E2E8F0] px-3 sm:px-3.5 py-3"
                      >
                        <p className="text-[10px] sm:text-[11px] font-mono font-bold uppercase text-[#073997]">
                          {m.yr}
                        </p>
                        <p className="text-base sm:text-xl font-black text-[#0A1B42] font-display tabular-nums leading-tight mt-0.5">
                          {m.seats}
                        </p>
                        <p className="text-[10.5px] sm:text-xs font-semibold text-[#526075] font-marathi truncate mt-0.5">
                          {m.sub}
                        </p>
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('elections', undefined, 'home-elections')}
                  className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] border border-[#0A1B42]/30 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors shadow-xs"
                >
                  <Landmark className="w-4 h-4" />
                  <span>
                    {currentLang === 'mr'
                      ? 'संपूर्ण निवडणूक अभिलेख (२००७–२०२६)'
                      : currentLang === 'hi'
                      ? 'संपूर्ण चुनाव अभिलेख (2007–2026)'
                      : 'Open Complete Electoral Archive'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </div>

          {/* Unified Equal-Height 3-Column Electoral Mandate Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {homeElectionSeries.map((series, idx) => {
              const pct =
                series.totalSeats > 0
                  ? Math.round((series.bvaSeats / series.totalSeats) * 100)
                  : 0;
              const is2026Mandate = series.bvaSeats === 71 && series.totalSeats === 115;
              return (
                <motion.button
                  key={`${series.body}-${series.year}`}
                  type="button"
                  data-testid={is2026Mandate ? 'mandate-71-series-card' : undefined}
                  onClick={() =>
                    is2026Mandate
                      ? jumpToNagarsevakRoster()
                      : onNavigate('elections', undefined, 'home-elections')
                  }
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.08, ease: EASE_OUT_EXPO }}
                  className={`h-full text-left rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-3.5 transition-all cursor-pointer shadow-2xs ${
                    is2026Mandate
                      ? 'bg-[#FFFDF5] hover:bg-[#FEFCE8] border-2 border-[#D4A000]/70 hover:border-[#0A1B42]'
                      : 'bg-white hover:bg-[#FFFDF5] border border-[#E2E8F0] hover:border-[#0A1B42]/55'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#073997] font-display">
                        {t(series.label, currentLang)}
                      </span>
                      <span className="text-3xl font-black text-[#0A1B42] font-display tabular-nums">
                        {series.bvaSeats}/{series.totalSeats}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${pct}%` }}
                        viewport={{ once: false, amount: 0.3 }}
                        transition={{ duration: 0.85, delay: idx * 0.08, ease: EASE_OUT_EXPO }}
                        className="h-full rounded-full bg-gradient-to-r from-[#0A1B42] via-[#073997] to-[#D4A000]"
                      />
                    </div>
                  </div>
                  <div className="space-y-2 flex-1 flex flex-col justify-between">
                    <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                      {t(series.note, currentLang)}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#073997] pt-1">
                      <span>
                        {is2026Mandate
                          ? currentLang === 'mr'
                            ? '७० बविआ नगरसेवक यादी पहा'
                            : currentLang === 'hi'
                            ? '70 बविआ नगरसेवक सूची देखें'
                            : 'View 70 Ward-Wise Nagarsevaks'
                          : currentLang === 'mr'
                          ? 'निवडणूक अभिलेख पहा'
                          : currentLang === 'hi'
                          ? 'चुनाव अभिलेख देखें'
                          : 'View Electoral Record'}
                      </span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
          {/* Interactive 70 BVA Nagarsevaks Directory (Compact Expandable View + Live Ward Search) */}
          <NagarsevakDirectory
            currentLang={currentLang}
            compact={true}
            onOpenFullPage={() => onNavigate('elections', 'nagarsevaks', 'home-elections')}
          />
        </div>
      </section>

      <div className="bva-section-divider" aria-hidden="true" />

      {/* 8.5. BVA VOLUNTARY MEMBERSHIP SECTION — Live Animated 27:17 Card Preview, Persistent Issuance & Lookup */}
      <BvaMembershipSection currentLang={currentLang} />

      <div className="bva-section-divider" aria-hidden="true" />

      {/* 9. EXPLORE VASAI–VIRAR — Centered Animated Header + Interactive Google Maps Explorer */}
      <section id="home-explore" className="bva-section scroll-mt-24 bg-[#FAF9F5]/86 backdrop-blur-[2px]">
        <AmbientMotionBackdrop variant="warm" />
        <div className="bva-container relative z-10 space-y-5">
          <SectionHeader
            eyebrow={
              currentLang === 'mr'
                ? `वसई–विरार पर्यटन व वारसा शोधक · ${VASAI_VIRAR_DESTINATIONS.length} स्थळे · GOOGLE MAPS`
                : currentLang === 'hi'
                ? `वसई–विरार पर्यटन एवं विरासत खोज · ${VASAI_VIRAR_DESTINATIONS.length} स्थल · GOOGLE MAPS`
                : `DISCOVER VASAI–VIRAR · ${VASAI_VIRAR_DESTINATIONS.length} DESTINATIONS · GOOGLE MAPS`
            }
            title={
              currentLang === 'mr'
                ? 'मंदिरे, समुद्रकिनारे, ऐतिहासिक किल्ले, निसर्ग व धबधबे'
                : currentLang === 'hi'
                ? 'मंदिर, समुद्र तट, ऐतिहासिक किले, प्रकृति और झरने'
                : 'Explore Temples, Coastal Forts, Beaches & Wildlife'
            }
            summary={
              currentLang === 'mr'
                ? 'जीवदानी देवी मंदिर, वसई व अर्नाळा किल्ले, तुंगारेश्वर वन्यजीव अभयारण्य आणि निसर्गसंपन्न समुद्रकिनाऱ्यांचा थेट Google Maps सह सविस्तर शोधक.'
                : currentLang === 'hi'
                ? 'जीवदानी माता मंदिर, वसई व अर्नाला किले, तुंगारेश्वर अभयारण्य और समुद्र तटों का इंटरैक्टिव Google Maps एक्सप्लोरर।'
                : 'Browse 47+ verified temples, Portuguese-Maratha coastal forts, Arabian Sea beaches, and Tungareshwar wildlife trails synchronized live with Google Maps.'
            }
          >
            <button
              type="button"
              onClick={() => onNavigate('explore', undefined, 'home-explore')}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] border border-[#0A1B42]/25 text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
            >
              <span>
                {currentLang === 'mr'
                  ? 'पूर्ण पर्यटन नकाशा उघडा'
                  : currentLang === 'hi'
                  ? 'पूर्ण पर्यटन मानचित्र खोलें'
                  : 'Open Full-Screen Explorer'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </SectionHeader>

          <Suspense
            fallback={
              <div className="w-full min-h-[280px] rounded-2xl bg-white border border-[#DCE3EE] flex items-center justify-center text-sm font-bold text-[#073997]">
                {currentLang === 'mr'
                  ? 'वसई–विरार नकाशा लोड होत आहे…'
                  : currentLang === 'hi'
                  ? 'वसई–विरार मानचित्र लोड हो रहा है…'
                  : 'Loading Interactive Vasai–Virar Map…'}
              </div>
            }
          >
            <DiscoverVasaiVirarExplorer
              currentLang={currentLang}
              mode="embedded"
              onOpenFullPage={() => onNavigate('explore', undefined, 'home-explore')}
            />
          </Suspense>
        </div>
      </section>
    </div>
  );
};
