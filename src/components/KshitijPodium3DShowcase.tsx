import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import { Lang } from '../data/dossier/types';
import {
  computePodiumScrollProgress,
  getLocalizedPodiumScenes,
  getPodiumTypographyClasses,
  resolvePodiumPhase
} from '../utils/podiumTypographyRules';

gsap.registerPlugin(ScrollTrigger);

interface KshitijPodium3DShowcaseProps {
  currentLang: Lang;
  /** Optional parent scroll track (e.g. sticky right column track on desktop) so all 5 phases scrub cleanly while pinned in view */
  scrollTrackRef?: React.RefObject<HTMLElement | null>;
}

const GOLD_MOTES = [
  { left: '10%', top: '16%', size: 6, delay: '0s' },
  { left: '86%', top: '14%', size: 7, delay: '0.9s' },
  { left: '15%', top: '42%', size: 5, delay: '1.8s' },
  { left: '89%', top: '38%', size: 6, delay: '0.5s' },
  { left: '11%', top: '66%', size: 5, delay: '1.4s' },
  { left: '87%', top: '62%', size: 6, delay: '2.3s' },
  { left: '26%', top: '26%', size: 4, delay: '1.1s' },
  { left: '74%', top: '24%', size: 4, delay: '2.0s' }
] as const;

/**
 * Star Centerpiece: Cinematic Multilingual 3D Leadership Showcase — Kshitij Thakur (Dada)
 * - Centers the unmodified full-length podium cutout (kshitij_dada_podium_full.png)
 * - Auto-synced to active site language (English / Marathi / Hindi) — zero duplicate language selector
 * - Deterministic scroll-driven 5-scene progression + 1:1 synced dot indicator (zero numeric 01/05 or 05 clutter)
 * - High-contrast semi-transparent dark overlay (bg-[#0A1B42]/70 + backdrop-filter: blur(8px)) strictly over the lower wooden podium:
 *   keeps active scroll-synchronized 3D typography ALWAYS visible and legible without ever covering Dada's face, shirt, mic, or hands
 */
export const KshitijPodium3DShowcase: React.FC<KshitijPodium3DShowcaseProps> = ({
  currentLang,
  scrollTrackRef
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const bgParallaxRef = useRef<HTMLDivElement | null>(null);
  const podiumSheenRef = useRef<HTMLDivElement | null>(null);
  const sweepRef = useRef<HTMLDivElement | null>(null);
  const backWatermarkRef = useRef<HTMLDivElement | null>(null);

  const manualScrollAnchorYRef = useRef<number | null>(null);
  const [scrollPhaseIdx, setScrollPhaseIdx] = useState<number>(0);
  const [manualPhaseIdx, setManualPhaseIdx] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const scenes = useMemo(() => getLocalizedPodiumScenes(currentLang), [currentLang]);
  const typo = useMemo(() => getPodiumTypographyClasses(currentLang), [currentLang]);

  const activePhaseIdx = manualPhaseIdx !== null ? manualPhaseIdx : scrollPhaseIdx;
  const activeScene = scenes[activePhaseIdx] || scenes[0];

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Deterministic 1:1 scroll sync for active scene AND active dot across desktop wheel, Lenis, touch, and programmatic scroll
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (reducedMotion) {
      setScrollPhaseIdx(4);
      return;
    }

    let rafId: number | null = null;
    const syncFromScroll = () => {
      rafId = null;
      const isDesktop = window.innerWidth >= 1024;
      const targetEl = scrollTrackRef?.current || wrapperRef.current;
      if (!targetEl) return;

      // Release manual dot preview immediately once the user resumes scrolling
      if (
        manualScrollAnchorYRef.current !== null &&
        Math.abs(window.scrollY - manualScrollAnchorYRef.current) > 14
      ) {
        manualScrollAnchorYRef.current = null;
        setManualPhaseIdx(null);
      }

      const rect = targetEl.getBoundingClientRect();
      const progress = computePodiumScrollProgress(
        rect.top,
        rect.height,
        window.innerHeight,
        isDesktop
      );
      const resolved = resolvePodiumPhase(progress);
      setScrollPhaseIdx((prev) => (prev === resolved.phaseIndex ? prev : resolved.phaseIndex));
    };

    const scheduleSync = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(syncFromScroll);
    };

    syncFromScroll();
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    ScrollTrigger.addEventListener('scrollEnd', scheduleSync);

    return () => {
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
      ScrollTrigger.removeEventListener('scrollEnd', scheduleSync);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion, scrollTrackRef]);

  // GSAP ScrollTrigger parallax layers (halo, watermark depth, podium wood reflection, specular glint)
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper || reducedMotion) return;

    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
    const hasTrack = Boolean(scrollTrackRef?.current);
    const triggerEl = scrollTrackRef?.current || wrapper;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: triggerEl,
          start: isDesktop ? 'top 60%' : hasTrack ? 'top 24%' : 'top 80%',
          end: isDesktop ? 'bottom 88%' : hasTrack ? 'bottom 84%' : 'bottom 20%',
          scrub: 0.65,
          invalidateOnRefresh: true,
          onUpdate: () => {
            if (!triggerEl) return;
            const rect = triggerEl.getBoundingClientRect();
            const progress = computePodiumScrollProgress(
              rect.top,
              rect.height,
              window.innerHeight,
              window.innerWidth >= 1024
            );
            const resolved = resolvePodiumPhase(progress);
            if (
              manualScrollAnchorYRef.current === null ||
              Math.abs(window.scrollY - manualScrollAnchorYRef.current) > 14
            ) {
              if (manualScrollAnchorYRef.current !== null) {
                manualScrollAnchorYRef.current = null;
                setManualPhaseIdx(null);
              }
              setScrollPhaseIdx((prev) =>
                prev === resolved.phaseIndex ? prev : resolved.phaseIndex
              );
            }
          }
        }
      });

      if (bgParallaxRef.current) {
        tl.fromTo(
          bgParallaxRef.current,
          { y: 12, scale: 0.96 },
          { y: -14, scale: 1.05, duration: 1 },
          0
        );
      }

      if (backWatermarkRef.current) {
        tl.fromTo(
          backWatermarkRef.current,
          { x: -16, rotateY: 14, scale: 0.94 },
          { x: 16, rotateY: -14, scale: 1.04, duration: 1 },
          0
        );
      }

      if (podiumSheenRef.current) {
        tl.fromTo(
          podiumSheenRef.current,
          { opacity: 0.15, xPercent: -35 },
          { opacity: 0.72, xPercent: 30, duration: 1 },
          0
        );
      }

      if (sweepRef.current) {
        tl.fromTo(
          sweepRef.current,
          { xPercent: -120, opacity: 0.15 },
          { xPercent: 140, opacity: 0.75, duration: 1 },
          0
        );
      }
    }, wrapper);

    ScrollTrigger.refresh();
    return () => {
      ctx.revert();
    };
  }, [reducedMotion, scrollTrackRef]);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    let alive = true;
    document.fonts?.ready?.then(() => {
      if (alive) ScrollTrigger.refresh();
    });

    const ro = new ResizeObserver(() => {
      if (alive) ScrollTrigger.refresh();
    });
    ro.observe(wrapper);

    return () => {
      alive = false;
      ro.disconnect();
    };
  }, []);

  const handleSelectDot = (idx: number) => {
    manualScrollAnchorYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
    setManualPhaseIdx(idx);
  };

  return (
    <div
      ref={wrapperRef}
      data-testid="kshitij-podium-3d-stage"
      data-active-lang={currentLang}
      data-active-phase={activePhaseIdx + 1}
      aria-label={typo.ariaLabel}
      className="bva-podium-perspective touch-pan-y relative w-full h-[270px] sm:h-[340px] lg:h-[365px] flex flex-col items-center justify-end overflow-hidden rounded-2xl bg-gradient-to-b from-[#FFFDF7] via-[#FAF0D2] to-[#EBD8A7] border border-[#D8AD58]/65 shadow-[inset_0_2px_18px_rgba(216,173,88,0.22)] select-none"
    >
      {/* Screen-reader accessible single-language transcript */}
      <div className="sr-only" aria-live="polite">
        <p>{activeScene.headline}</p>
      </div>

      {/* LAYER 1 (z-0): Cinematic Golden Spotlight Beams, Halo & Rotating Architectural Rings */}
      <div
        ref={bgParallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      >
        <div
          className="bva-spotlight-sway absolute -top-10 left-1/2 w-[320px] h-[360px]"
          style={{
            background:
              'conic-gradient(from 180deg at 50% 0%, transparent 138deg, rgba(255, 224, 130, 0.42) 168deg, rgba(255, 245, 200, 0.52) 180deg, rgba(255, 224, 130, 0.42) 192deg, transparent 222deg)'
          }}
        />
        <div
          className="bva-halo-breathe absolute top-[34%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] sm:w-[375px] sm:h-[375px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 215, 122, 0.62) 0%, rgba(216, 173, 88, 0.28) 42%, rgba(229, 138, 25, 0.08) 66%, transparent 78%)'
          }}
        />
        <div className="absolute top-[12%] left-1/2 -translate-x-1/2 w-[275px] h-[275px] rounded-full border border-dashed border-[#B88424]/45 animate-[spin_48s_linear_infinite]" />
        <div className="absolute top-[17%] left-1/2 -translate-x-1/2 w-[215px] h-[215px] rounded-full border border-dotted border-[#E58A19]/50 animate-[spin_34s_linear_infinite_reverse]" />
      </div>

      {/* Atmospheric Floating Golden Embers */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
        {GOLD_MOTES.map((mote, i) => (
          <span
            key={i}
            className="bva-gold-mote absolute rounded-full"
            style={{
              left: mote.left,
              top: mote.top,
              width: `${mote.size}px`,
              height: `${mote.size}px`,
              animationDelay: mote.delay,
              background:
                'radial-gradient(circle, #FFF8E6 0%, #FFD77A 52%, rgba(229,138,25,0) 100%)',
              boxShadow: '0 0 12px rgba(216, 173, 88, 0.85)'
            }}
          />
        ))}
      </div>

      {/* LAYER 1B (z-10, BEHIND Dada's shoulders via transparent PNG alpha occlusion) */}
      <div
        ref={backWatermarkRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-[24%] inset-x-2 z-10 text-center [transform-style:preserve-3d]"
      >
        <p
          className={`bva-gold-3d-backdrop font-black uppercase tracking-[0.06em] opacity-20 leading-none select-none ${typo.fontClass} ${
            currentLang === 'en' ? 'text-3xl sm:text-[36px]' : 'text-4xl sm:text-[42px]'
          }`}
        >
          {scenes[0].headline}
        </p>
      </div>

      {/* LAYER 2 (z-10): CENTERED UNMODIFIED FULL-LENGTH PHOTOGRAPH — Kshitij Thakur (Dada) at Wooden Podium */}
      <div className="relative z-10 w-full h-full flex justify-center items-end pt-3 pointer-events-none">
        <img
          src="/images/verified/kshitij_dada_podium_full.png"
          data-testid="kshitij-dada-lectern-image"
          alt={
            currentLang === 'mr'
              ? 'क्षितिज ठाकूर (दादा) — व्यासपीठावरून जनतेशी संवाद साधताना'
              : currentLang === 'hi'
              ? 'क्षितिज ठाकुर (दादा) — लकड़ी के पोडियम से जनता को संबोधित करते हुए'
              : 'Kshitij Thakur (Dada) standing behind a wooden podium addressing citizens'
          }
          onLoad={() => ScrollTrigger.refresh()}
          className="h-[95%] w-auto max-w-[92%] object-contain object-bottom mx-auto drop-shadow-[0_20px_34px_rgba(10,27,66,0.26)]"
        />

        {/* Warm golden podium wood reflection ONLY across lower podium (never face/hands) */}
        <div
          ref={podiumSheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-[18%] h-[38%] opacity-35 mix-blend-soft-light"
          style={{
            background:
              'linear-gradient(112deg, transparent 15%, rgba(255, 243, 222, 0.78) 48%, rgba(216, 173, 88, 0.58) 58%, transparent 82%)'
          }}
        />
      </div>

      {/* LAYER 3 (z-20): HIGH-CONTRAST SEMI-TRANSPARENT DARK OVERLAY (bg-[#0A1B42]/70 + backdrop-filter: blur(8px))
          Strictly over the lower wooden podium — zero 05 / 01/05 counters, always-visible 3D gold text & 1:1 synced moving dot! */}
      <div
        data-testid="podium-active-3d-overlay"
        className="absolute bottom-2.5 inset-x-2.5 sm:inset-x-3 z-20"
      >
        <div className="bva-podium-glass-stage bg-[#0A1B42]/70 backdrop-blur-[8px] relative rounded-2xl px-3.5 py-3 sm:px-4 sm:py-3 overflow-hidden">
          {/* Scroll-synchronized golden specular sweep */}
          <div
            ref={sweepRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/3 w-2/3 opacity-35"
            style={{
              background:
                'linear-gradient(105deg, transparent 0%, rgba(255, 243, 222, 0.42) 48%, rgba(255, 215, 122, 0.25) 58%, transparent 100%)'
            }}
          />

          {/* Active Scroll-Driven 3D Metallic Gold Headline (NEVER blanks out mid-scroll; swaps instantaneously!) */}
          <div className="relative z-10 min-h-[44px] sm:min-h-[48px] flex items-center justify-center text-center">
            <motion.p
              key={activeScene.id}
              data-testid={`podium-scene-${activePhaseIdx + 1}`}
              initial={reducedMotion ? false : { opacity: 0.45, y: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className={`bva-gold-3d-hero font-black leading-[1.18] ${typo.fontClass} ${
                activePhaseIdx === 0 || activePhaseIdx === 4
                  ? currentLang === 'en'
                    ? 'text-xl sm:text-2xl'
                    : 'text-[22px] sm:text-[25px]'
                  : currentLang === 'en'
                  ? 'text-[14px] sm:text-[16px]'
                  : 'text-[15px] sm:text-[18px]'
              }`}
            >
              {activeScene.words.map((word, idx) => (
                <span
                  key={`${currentLang}-${activeScene.id}-${idx}`}
                  data-word
                  className="inline-block mx-1"
                >
                  {word}
                </span>
              ))}
            </motion.p>
          </div>

          {/* Synchronized 5-Dot Progress Indicator (100% Locked 1:1 with Active Scene — Zero layoutId Sticky Drift!) */}
          <div
            data-testid="podium-dots-track"
            className="relative z-10 mt-2.5 flex items-center justify-center gap-2"
          >
            {scenes.map((sc, idx) => {
              const isCurrent = idx === activePhaseIdx;
              return (
                <button
                  key={sc.id}
                  type="button"
                  data-testid={`podium-dot-${idx + 1}`}
                  data-active={isCurrent ? 'true' : 'false'}
                  onClick={() => handleSelectDot(idx)}
                  aria-label={sc.headline}
                  aria-pressed={isCurrent}
                  className={`h-2 rounded-full transition-[width,background-color,box-shadow] duration-150 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FFD77A] ${
                    isCurrent
                      ? 'w-7 bg-[#FFD77A] shadow-[0_0_12px_rgba(255,215,122,0.95)]'
                      : idx < activePhaseIdx
                      ? 'w-2 bg-[#D8AD58]/80 hover:bg-[#FFD77A]'
                      : 'w-2 bg-white/35 hover:bg-white/65'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
