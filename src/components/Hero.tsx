import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, MapPin, Pause, Play } from 'lucide-react';
import { Lang, RouteId } from '../data/dossier/types';
import { AmbientMotionBackdrop } from './AmbientMotionBackdrop';

const HERO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface HeroProps {
  currentLang: Lang;
  onNavigate: (route: RouteId, subTab?: string, originSectionId?: string) => void;
}

/**
 * Refined Gallery-Grade 3-Zone Leadership Hero:
 * - Preserves exact leader placement: LEFT -> Kshitij Thakur (Dada), CENTER -> Joint Portrait, RIGHT -> Hitendra Thakur (Appa)
 * - Living GPU-composited ambient backdrop (drifting gold/ice orbs + coastal contours) + breathing halo
 * - Warm archival alabaster canvas (#FAF9F5) with iOS/Android 100dvh viewport framing
 */
export const Hero: React.FC<HeroProps> = ({ currentLang, onNavigate }) => {
  const heroRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced && videoRef.current) {
      videoRef.current.pause();
      setVideoPlaying(false);
    }
  }, []);

  const toggleAmbientVideo = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
      setVideoPlaying(true);
    } else {
      vid.pause();
      setVideoPlaying(false);
    }
  };

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        if (heroRef.current) {
          const rect = heroRef.current.getBoundingClientRect();
          const h = heroRef.current.offsetHeight || window.innerHeight;
          setScrollProgress(Math.min(1, Math.max(0, -rect.top / h)));
        }
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const sp = scrollProgress;
  const leftX = -sp * 28;
  const rightX = sp * 28;
  const sideOpacity = Math.max(0.12, 1 - sp * 1.25);
  const photoScale = 1 - sp * 0.04;
  const photoY = -sp * 16;

  const copy = {
    slogan: {
      mr: 'स्थानिक जनतेचा आवाज · वसई–विरारच्या शाश्वत विकासाचा प्रवास',
      en: 'Rooted in Vasai–Virar · A Verified Public-Service & Development Journey',
      hi: 'वसई–विरार की जन-आवाज़ · प्रमाणित जनसेवा एवं क्षेत्रीय विकास यात्रा'
    },
    leftRole: {
      mr: 'बविआ नेते · माजी तीनवेळा आमदार, नालासोपारा (२००९–२०२४)',
      en: 'BVA Leader · Former 3-Term MLA, Nalasopara (2009–2024)',
      hi: 'बविआ नेता · पूर्व 3 बार विधायक, नालासोपारा (2009–2024)'
    },
    leftSummary: {
      mr: 'नालासोपारा मतदारसंघातील तीन कार्यकाळांचे प्रतिनिधित्व, शहरी सुविधा व युवा संवादाशी निगडित नेतृत्व.',
      en: 'Represented 132-Nalasopara across three terms with focus on suburban infrastructure and youth engagement.',
      hi: '132-नालासोपारा के तीन कार्यकालों तक प्रतिनिधि; शहरी अवसंरचना एवं युवा संवाद से जुड़ा नेतृत्व।'
    },
    rightRole: {
      mr: 'प्रमुख नेते · माजी बहुकार्यकाळ आमदार, वसई',
      en: 'Principal BVA Leader · Former Multi-Term MLA, Vasai',
      hi: 'प्रमुख बविआ नेता · पूर्व बहु-कार्यकाल विधायक, वसई'
    },
    rightSummary: {
      mr: 'वसई–विरार प्रादेशिक राजकारण, शैक्षणिक विस्तार, सांस्कृतिक उपक्रम आणि पाणीपुरवठा पाठपुराव्याचे मध्यवर्ती नेतृत्व.',
      en: 'Central figure in Vasai–Virar’s public life, associated with regional education, cultural festivals, and water advocacy.',
      hi: 'वसई–विरार की क्षेत्रीय राजनीति, शैक्षणिक विस्तार, सांस्कृतिक उत्सव और जल अभियान के केंद्रीय व्यक्तित्व।'
    },
    ctaJourney: {
      mr: 'आमचा प्रवास जाणून घ्या',
      en: 'Explore Our Journey',
      hi: 'हमारी यात्रा जानें'
    },
    ctaDiscover: {
      mr: 'वसई–विरार पर्यटन नकाशा',
      en: 'Discover Vasai–Virar',
      hi: 'वसई–विरार की खोज करें'
    }
  };

  return (
    <section
      ref={heroRef}
      id="hero"
      className="relative w-full bg-[#FAF9F5] overflow-hidden pt-4 sm:pt-6 lg:pt-7 pb-8 select-none"
    >
      {/* Living Atmospheric Motion Layer (Documentary Video + Ambient Orbs + Coastal Contours) */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          className="w-full h-full object-cover scale-110 blur-[6px] opacity-[0.12] saturate-75"
        >
          <source src="/bva_hero_documentary.mp4" type="video/mp4" />
        </video>

        {/* Warm Archival Alabaster Scrim */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#FAF9F5]/86 via-[#FAF9F5]/72 to-[#FAF9F5]/96" />

        {/* GPU-composited drifting orbs & gliding Arabian Sea contour ribbons */}
        <AmbientMotionBackdrop variant="warm" />

        {/* Breathing Regal Gold Center Halo behind Leadership Portrait */}
        <div
          className="bva-halo-breathe absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] lg:w-[680px] lg:h-[680px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 240, 51, 0.22) 0%, rgba(212, 160, 0, 0.11) 42%, rgba(250, 249, 245, 0) 72%)'
          }}
        />
      </div>

      {/* Discreet Ambient Video Control */}
      <button
        type="button"
        onClick={toggleAmbientVideo}
        aria-pressed={!videoPlaying}
        aria-label={
          videoPlaying
            ? currentLang === 'mr'
              ? 'पार्श्वभूमी व्हिडिओ थांबवा'
              : currentLang === 'hi'
              ? 'पृष्ठभूमि गति रोकें'
              : 'Pause ambient background motion'
            : currentLang === 'mr'
            ? 'पार्श्वभूमी व्हिडिओ सुरू करा'
            : currentLang === 'hi'
            ? 'पृष्ठभूमि गति शुरू करें'
            : 'Play ambient background motion'
        }
        className="hidden sm:inline-flex items-center gap-1.5 absolute top-4 right-5 z-30 px-2.5 py-1.5 rounded-lg bg-white/85 hover:bg-white border border-[#E2E8F0] text-[11px] font-semibold text-[#0A1B42] backdrop-blur-sm cursor-pointer transition-colors"
      >
        {videoPlaying ? <Pause className="w-3 h-3 text-[#073997]" /> : <Play className="w-3 h-3 text-[#073997]" />}
        <span>
          {videoPlaying
            ? currentLang === 'mr'
              ? 'गती थांबवा'
              : currentLang === 'hi'
              ? 'गति रोकें'
              : 'Pause Motion'
            : currentLang === 'mr'
            ? 'गती सुरू करा'
            : currentLang === 'hi'
            ? 'गति शुरू करें'
            : 'Play Motion'}
        </span>
      </button>

      {/* MOBILE LAYOUT (< lg) — iOS & Android Optimized */}
      <div className="lg:hidden w-full max-w-md mx-auto px-4 relative z-10 flex flex-col items-center">
        <p className="text-[11px] font-bold tracking-[0.18em] uppercase text-[#073997] text-center mb-2 font-display">
          VASAI · VIRAR · NALASOPARA · PALGHAR
        </p>

        <div className="w-full relative flex items-end justify-center pt-1">
          <img
            src="/bva_leaders_clean.png"
            alt="Kshitij Thakur (Dada) and Hitendra Thakur (Appa) — Bahujan Vikas Aaghadi"
            className="w-full h-auto max-h-[290px] sm:max-h-[340px] object-contain object-bottom relative z-10 drop-shadow-[0_14px_26px_rgba(10,27,66,0.14)]"
            loading="eager"
          />
        </div>

        {/* Preserved Opposite-Side Order: Kshitij (Dada) LEFT, Hitendra (Appa) RIGHT */}
        <div className="w-full grid grid-cols-2 gap-2.5 pt-3 border-t border-[#E2E8F0] items-stretch">
          <button
            type="button"
            onClick={() => onNavigate('leadership', 'kshitij-thakur', 'home-hero')}
            className="p-3 min-h-[76px] rounded-xl bg-white/95 border border-[#E2E8F0] text-left cursor-pointer hover:border-[#0A1B42] active:scale-[0.99] transition-all flex flex-col justify-between"
          >
            <p className="text-[10px] font-bold text-[#073997] uppercase tracking-wider">
              132 · Nalasopara
            </p>
            <div>
              <h2 className="text-[13px] font-black text-[#0A1B42] leading-tight mt-0.5 font-display">
                KSHITIJ THAKUR <span className="text-[#073997] font-bold">(Dada)</span>
              </h2>
              <p className="text-[11px] text-[#526075] font-marathi mt-0.5">क्षितिज ठाकूर (दादा)</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('leadership', 'hitendra-thakur', 'home-hero')}
            className="p-3 min-h-[76px] rounded-xl bg-white/95 border border-[#E2E8F0] text-left cursor-pointer hover:border-[#0A1B42] active:scale-[0.99] transition-all flex flex-col justify-between"
          >
            <p className="text-[10px] font-bold text-[#9B7400] uppercase tracking-wider">
              133 · Vasai
            </p>
            <div>
              <h2 className="text-[13px] font-black text-[#0A1B42] leading-tight mt-0.5 font-display">
                HITENDRA THAKUR <span className="text-[#9B7400] font-bold">(Appa)</span>
              </h2>
              <p className="text-[11px] text-[#526075] font-marathi mt-0.5">हितेंद्र ठाकूर (अप्पा)</p>
            </div>
          </button>
        </div>

        <p className="text-xs font-bold text-[#0A1B42] font-marathi text-center mt-3.5 leading-relaxed">
          {copy.slogan[currentLang]}
        </p>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
          <button
            type="button"
            onClick={() => onNavigate('about', 'timeline', 'home-hero')}
            className="w-full py-3.5 px-4 min-h-[46px] bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] border border-[#0A1B42]/25 text-xs font-extrabold uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
          >
            <span>{copy.ctaJourney[currentLang]}</span>
            <ArrowRight className="w-4 h-4 text-[#0A1B42]" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('explore', undefined, 'home-hero')}
            className="w-full py-3.5 px-4 min-h-[46px] bg-white hover:bg-[#FAF9F5] text-[#0A1B42] border border-[#0A1B42]/20 text-xs font-extrabold uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <MapPin className="w-4 h-4 text-[#073997]" />
            <span>{copy.ctaDiscover[currentLang]}</span>
          </button>
        </div>
      </div>

      {/* DESKTOP 3-ZONE BALANCED COMPOSITION (>= lg) */}
      <div className="hidden lg:flex bva-container-wide relative z-10 items-center justify-between min-h-[calc(100dvh-144px)] gap-4">
        {/* LEFT ZONE: KSHITIJ THAKUR (DADA) */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: HERO_EASE }}
          style={{
            transform: `translate3d(${leftX}px, 0, 0)`,
            opacity: mounted ? sideOpacity : 0
          }}
          className="w-[310px] xl:w-[370px] 2xl:w-[420px] shrink-0 flex flex-col justify-center text-left space-y-3.5 z-20"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#073997]">
            132 — NALASOPARA · LEGISLATIVE RECORD
          </p>
          <div className="w-16 h-[2.5px] bg-gradient-to-r from-[#D4A000] to-[#073997] rounded-full" />

          <button
            type="button"
            onClick={() => onNavigate('leadership', 'kshitij-thakur', 'home-hero')}
            className="text-left group cursor-pointer focus:outline-none"
          >
            <h2 className="text-4xl xl:text-5xl 2xl:text-[52px] font-black text-[#0A1B42] font-display tracking-tight leading-[0.96] uppercase group-hover:text-[#073997] transition-colors">
              KSHITIJ
              <br />
              <span className="text-[#073997]">THAKUR</span>
            </h2>
            <p className="text-base xl:text-lg font-bold text-[#0A1B42] font-marathi mt-1.5">
              {currentLang === 'en'
                ? 'Kshitij Thakur (Dada)'
                : currentLang === 'hi'
                ? 'क्षितिज ठाकुर (दादा)'
                : 'क्षितिज ठाकूर (दादा)'}
            </p>
          </button>

          <p className="text-xs font-bold text-[#0A1B42] tracking-wide">
            {copy.leftRole[currentLang]}
          </p>
          <p className="bva-body-text max-w-xs">
            {copy.leftSummary[currentLang]}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('explore', undefined, 'home-hero')}
              className="inline-flex items-center gap-2 px-5 py-3.5 bg-white/95 hover:bg-white text-[#0A1B42] text-xs font-extrabold uppercase tracking-wider rounded-xl border border-[#0A1B42]/20 hover:border-[#0A1B42] shadow-xs transition-all cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 text-[#073997]" />
              <span>{copy.ctaDiscover[currentLang]}</span>
            </button>
          </div>
        </motion.div>

        {/* CENTER ZONE: Authentic Unobstructed Joint Leadership Portrait */}
        <div
          style={{
            transform: `scale(${photoScale}) translate3d(0, ${photoY}px, 0)`
          }}
          className="flex-1 flex flex-col items-center justify-end relative z-10"
        >
          {/* Subtle Floating Architectural Crest Ring */}
          <motion.div
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
            className="pointer-events-none absolute top-[14%] w-[360px] h-[360px] xl:w-[440px] xl:h-[440px] rounded-full border border-dashed border-[#0A1B42]/14"
          />

          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: HERO_EASE }}
            className="mb-1.5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.26em] text-[#0A1B42]/75 font-display"
          >
            <span className="w-10 h-px bg-gradient-to-r from-transparent to-[#D4A000]" aria-hidden="true" />
            <span>VASAI · VIRAR · NALASOPARA · PALGHAR</span>
            <span className="w-10 h-px bg-gradient-to-l from-transparent to-[#D4A000]" aria-hidden="true" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.75, ease: HERO_EASE }}
            className="relative z-10 w-full flex items-end justify-center"
          >
            <img
              src="/bva_leaders_clean.png"
              alt="Kshitij Thakur (Dada) and Hitendra Thakur (Appa) — Bahujan Vikas Aaghadi"
              className="w-auto h-auto max-h-[470px] lg:max-h-[540px] xl:max-h-[600px] 2xl:max-h-[645px] object-contain object-bottom drop-shadow-[0_22px_44px_rgba(10,27,66,0.16)]"
              loading="eager"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease: HERO_EASE }}
            className="mt-3 text-center border-t border-[#0A1B42]/18 pt-2.5 px-6 flex flex-col items-center gap-1.5"
          >
            <p className="text-xs sm:text-sm font-bold text-[#0A1B42] font-marathi">
              {copy.slogan[currentLang]}
            </p>
          </motion.div>
        </div>

        {/* RIGHT ZONE: HITENDRA THAKUR (APPA) */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: HERO_EASE }}
          style={{
            transform: `translate3d(${rightX}px, 0, 0)`,
            opacity: mounted ? sideOpacity : 0
          }}
          className="w-[310px] xl:w-[370px] 2xl:w-[420px] shrink-0 flex flex-col justify-center text-right space-y-3.5 z-20"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#9B7400] font-display">
            133 — VASAI · PRINCIPAL LEADERSHIP
          </p>
          <div className="w-16 h-[2.5px] bg-gradient-to-l from-[#D4A000] to-[#0A1B42] rounded-full ml-auto" />

          <button
            type="button"
            onClick={() => onNavigate('leadership', 'hitendra-thakur', 'home-hero')}
            className="text-right group cursor-pointer focus:outline-none ml-auto block"
          >
            <h1 className="text-4xl xl:text-5xl 2xl:text-[52px] font-black text-[#0A1B42] font-display tracking-tight leading-[0.96] uppercase group-hover:text-[#073997] transition-colors">
              HITENDRA
              <br />
              <span className="text-[#073997]">THAKUR</span>
            </h1>
            <p className="text-base xl:text-lg font-bold text-[#0A1B42] font-marathi mt-1.5">
              {currentLang === 'en'
                ? 'Hitendra Thakur (Appa)'
                : currentLang === 'hi'
                ? 'हितेंद्र ठाकुर (अप्पा)'
                : 'हितेंद्र ठाकूर (अप्पा)'}
            </p>
          </button>

          <p className="text-xs font-bold text-[#0A1B42] tracking-wide">
            {copy.rightRole[currentLang]}
          </p>
          <p className="bva-body-text max-w-xs ml-auto">
            {copy.rightSummary[currentLang]}
          </p>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate('about', 'timeline', 'home-hero')}
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#FFF033] hover:bg-[#f2e200] text-[#0A1B42] border border-[#0A1B42]/25 text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{copy.ctaJourney[currentLang]}</span>
              <ArrowRight className="w-4 h-4 text-[#0A1B42]" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
