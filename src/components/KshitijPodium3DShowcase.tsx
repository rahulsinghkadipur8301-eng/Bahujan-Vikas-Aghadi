import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Lang } from '../data/dossier/types';
import {
  getLocalizedPodiumScenes,
  getPodiumTypographyClasses,
  resolvePodiumPhase
} from '../utils/podiumTypographyRules';

gsap.registerPlugin(ScrollTrigger);

interface KshitijPodium3DShowcaseProps {
  currentLang: Lang;
}

const GOLD_MOTES = [
  { left: '12%', top: '18%', size: 5, delay: '0s' },
  { left: '84%', top: '14%', size: 6, delay: '1.1s' },
  { left: '18%', top: '44%', size: 4, delay: '2.2s' },
  { left: '88%', top: '40%', size: 5, delay: '0.7s' },
  { left: '10%', top: '68%', size: 4, delay: '1.7s' },
  { left: '86%', top: '64%', size: 5, delay: '2.8s' }
] as const;

/**
 * Premium Cinematic 3D Leadership Typography — Kshitij Thakur (Dada)
 * - Uses the unmodified supplied full-length podium cutout
 * - Auto-synced to existing website language (Marathi / Hindi / English) without a second switcher
 * - Single GSAP ScrollTrigger master timeline (scrub: 1, reversible, no parent pinning)
 * - Preserves exact scroll progress across mid-scroll language changes (e.g., 60% MR -> EN -> HI)
 * - True 3-layer spatial depth: Background behind Dada, Middle flanking sides, Foreground lower podium
 * - Face, white shirt, microphone, and hands remain 100% uncovered at all scroll positions & viewports
 */
export const KshitijPodium3DShowcase: React.FC<KshitijPodium3DShowcaseProps> = ({
  currentLang
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const bgParallaxRef = useRef<HTMLDivElement | null>(null);
  const podiumSheenRef = useRef<HTMLDivElement | null>(null);
  const sweepRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<HTMLDivElement | null>(null);

  const scene1Ref = useRef<HTMLDivElement | null>(null);
  const scene2Ref = useRef<HTMLDivElement | null>(null);
  const scene3Ref = useRef<HTMLDivElement | null>(null);
  const scene4Ref = useRef<HTMLDivElement | null>(null);
  const scene5Ref = useRef<HTMLDivElement | null>(null);

  // Persists exact master ScrollTrigger progress across language switches without restarting from 0
  const lastProgressRef = useRef<number>(0);
  const [activePhaseIdx, setActivePhaseIdx] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const scenes = useMemo(() => getLocalizedPodiumScenes(currentLang), [currentLang]);
  const typo = useMemo(() => getPodiumTypographyClasses(currentLang), [currentLang]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Build single reversible GSAP ScrollTrigger master timeline; rebuild cleanly on language switch while preserving exact scroll progress
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    if (reducedMotion) {
      setActivePhaseIdx(4);
      return;
    }

    const preservedScrollY = window.scrollY;
    const preservedProgress = lastProgressRef.current;

    const ctx = gsap.context(() => {
      const s1Words = scene1Ref.current?.querySelectorAll('[data-word]') ?? [];
      const s2Words = scene2Ref.current?.querySelectorAll('[data-word]') ?? [];
      const s3Words = scene3Ref.current?.querySelectorAll('[data-word]') ?? [];
      const s4Words = scene4Ref.current?.querySelectorAll('[data-word]') ?? [];
      const s5Words = scene5Ref.current?.querySelectorAll('[data-word]') ?? [];

      const tl = gsap.timeline({
        defaults: { ease: 'power2.out' },
        scrollTrigger: {
          trigger: wrapper,
          start: 'top 88%',
          end: 'bottom 22%',
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            lastProgressRef.current = self.progress;
            const resolved = resolvePodiumPhase(self.progress);
            setActivePhaseIdx((prev) =>
              prev === resolved.phaseIndex ? prev : resolved.phaseIndex
            );
          }
        }
      });

      // PHASE 1 (0–20%): First headline emerges from behind the left side of the podium with Y-axis rotation & golden glow
      tl.fromTo(
        scene1Ref.current,
        { opacity: 0, x: -34, rotateY: 28, scale: 0.88, z: -40 },
        { opacity: 1, x: 0, rotateY: 0, scale: 1, z: 0, duration: 0.14 },
        0.0
      );
      if (s1Words.length) {
        tl.fromTo(
          s1Words,
          { opacity: 0, y: 12, rotateY: 18 },
          { opacity: 1, y: 0, rotateY: 0, stagger: 0.02, duration: 0.11 },
          0.01
        );
      }
      tl.to(scene1Ref.current, { opacity: 0.16, y: -8, scale: 0.94, duration: 0.08 }, 0.19);

      // PHASE 2 (20–40%): Second headline enters around the podium corners with perspective + subtle background parallax
      if (bgParallaxRef.current) {
        tl.fromTo(
          bgParallaxRef.current,
          { y: 16, scale: 0.98 },
          { y: -14, scale: 1.04, duration: 0.8, ease: 'none' },
          0.18
        );
      }
      tl.fromTo(
        scene2Ref.current,
        { opacity: 0, x: 36, rotateY: -24, rotateX: 8, scale: 0.9 },
        { opacity: 1, x: 0, rotateY: 0, rotateX: 0, scale: 1, duration: 0.14 },
        0.2
      );
      if (s2Words.length) {
        tl.fromTo(
          s2Words,
          { opacity: 0, x: 18, rotateY: -16 },
          { opacity: 1, x: 0, rotateY: 0, stagger: 0.016, duration: 0.12 },
          0.21
        );
      }
      tl.to(scene2Ref.current, { opacity: 0.14, y: -10, duration: 0.08 }, 0.39);

      // PHASE 3 (40–60%): Third headline moves forward from background along Z-axis with golden particles
      if (particlesRef.current) {
        tl.fromTo(
          particlesRef.current,
          { opacity: 0.12 },
          { opacity: 0.88, duration: 0.22 },
          0.38
        );
      }
      tl.fromTo(
        scene3Ref.current,
        { opacity: 0, z: -120, scale: 0.82, rotateX: 10 },
        { opacity: 1, z: 0, scale: 1, rotateX: 0, duration: 0.14 },
        0.4
      );
      if (s3Words.length) {
        tl.fromTo(
          s3Words,
          { opacity: 0, y: 14, scale: 0.92 },
          { opacity: 1, y: 0, scale: 1, stagger: 0.014, duration: 0.12 },
          0.41
        );
      }
      tl.to(scene3Ref.current, { opacity: 0.14, z: -40, duration: 0.08 }, 0.59);

      // PHASE 4 (60–80%): Fourth headline glides behind the wooden podium with occlusion + warm podium reflection
      tl.fromTo(
        scene4Ref.current,
        { opacity: 0, x: -46, rotateY: 16, z: -60 },
        { opacity: 1, x: 0, rotateY: 0, z: -10, duration: 0.14 },
        0.6
      );
      if (s4Words.length) {
        tl.fromTo(
          s4Words,
          { opacity: 0, x: -16 },
          { opacity: 1, x: 0, stagger: 0.014, duration: 0.12 },
          0.61
        );
      }
      if (podiumSheenRef.current) {
        tl.fromTo(
          podiumSheenRef.current,
          { opacity: 0, xPercent: -35 },
          { opacity: 0.72, xPercent: 18, duration: 0.24 },
          0.62
        );
      }
      tl.to(scene4Ref.current, { opacity: 0.18, x: 22, duration: 0.08 }, 0.79);

      // PHASE 5 (80–100%): Final extruded metallic gold hero headline emerges cleanly in front of the LOWER wooden podium + golden light sweep
      tl.fromTo(
        scene5Ref.current,
        { opacity: 0, z: -90, y: 24, scale: 0.84, rotateX: 16 },
        { opacity: 1, z: 36, y: 0, scale: 1, rotateX: 0, duration: 0.12 },
        0.8
      );
      if (s5Words.length) {
        tl.fromTo(
          s5Words,
          { opacity: 0, y: 16, rotateY: -12 },
          { opacity: 1, y: 0, rotateY: 0, stagger: 0.022, duration: 0.1 },
          0.81
        );
      }
      if (sweepRef.current) {
        tl.fromTo(
          sweepRef.current,
          { xPercent: -125, opacity: 0 },
          { xPercent: 135, opacity: 0.85, duration: 0.14, ease: 'power1.inOut' },
          0.85
        );
      }
      // Brief elegant resting hold at 94–100%
      tl.to(scene5Ref.current, { scale: 1.02, duration: 0.06 }, 0.94);

      // Preserve exact scroll progress on mid-scroll language switches without restarting from 0
      if (preservedProgress > 0) {
        tl.progress(preservedProgress);
      }
    }, wrapper);

    // Ensure scroll position and ScrollTrigger geometry stay locked after language switch
    if (Math.abs(window.scrollY - preservedScrollY) > 2) {
      window.scrollTo({ top: preservedScrollY, behavior: 'auto' });
    }
    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
    };
  }, [currentLang, reducedMotion]);

  // Refresh ScrollTrigger measurements after webfonts finish loading and container resizes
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

  const [s1, s2, s3, s4, s5] = scenes;

  return (
    <div
      ref={wrapperRef}
      data-testid="kshitij-podium-3d-stage"
      data-active-lang={currentLang}
      data-active-phase={activePhaseIdx + 1}
      aria-label={typo.ariaLabel}
      className="bva-podium-perspective relative w-full min-h-[470px] sm:min-h-[530px] lg:min-h-[560px] flex flex-col items-center justify-end overflow-hidden rounded-2xl bg-gradient-to-b from-[#FFFDF7] via-[#FAF1D6] to-[#EFE1B8] border border-[#D8AD58]/45 shadow-inner select-none"
    >
      {/* Screen-reader accessible single-language transcript of all 5 scenes */}
      <div className="sr-only" aria-live="polite">
        {scenes.map((sc) => (
          <p key={sc.id}>{sc.headline}</p>
        ))}
      </div>

      {/* LAYER 1 (z-0 -> z-10): Background Atmospheric Depth, Soft Golden Lighting & Parallax Backdrop */}
      <div
        ref={bgParallaxRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      >
        <div
          className="absolute top-[36%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[400px] sm:h-[400px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 215, 122, 0.52) 0%, rgba(216, 173, 88, 0.24) 44%, rgba(229, 138, 25, 0.08) 68%, transparent 78%)'
          }}
        />
        <div className="absolute top-[16%] left-1/2 -translate-x-1/2 w-[290px] h-[290px] rounded-full border border-dashed border-[#D8AD58]/45 animate-[spin_58s_linear_infinite]" />
        <div className="absolute top-[20%] left-1/2 -translate-x-1/2 w-[235px] h-[235px] rounded-full border border-dotted border-[#E58A19]/45 animate-[spin_42s_linear_infinite_reverse]" />
      </div>

      {/* Restrained Atmospheric Golden Particles (intensify gently during Phase 3) */}
      <div
        ref={particlesRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-40"
      >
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
                'radial-gradient(circle, #FFF3DE 0%, #FFD77A 55%, rgba(229,138,25,0) 100%)',
              boxShadow: '0 0 10px rgba(216, 173, 88, 0.75)'
            }}
          />
        ))}
      </div>

      {/* LAYER 1B (z-10, BEHIND Dada & Wooden Podium via transparent PNG alpha occlusion!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 [transform-style:preserve-3d]"
      >
        {/* SCENE 1 (0–20%): Left upper-flank golden reveal emerging from behind the podium */}
        <div
          ref={scene1Ref}
          data-testid="podium-scene-1"
          className={`absolute top-4 sm:top-5 left-3 sm:left-4 max-w-[48%] text-left ${
            reducedMotion ? 'opacity-90' : ''
          }`}
        >
          <p
            className={`bva-gold-3d-extrude font-black leading-[1.15] ${typo.fontClass} ${typo.scene1Size}`}
          >
            {s1.words.map((word, idx) => (
              <span key={`${s1.id}-${idx}`} data-word className="inline-block mr-1.5">
                {word}
              </span>
            ))}
          </p>
        </div>

        {/* SCENE 2 (20–40%): Right upper-flank perspective words sweeping around the podium */}
        <div
          ref={scene2Ref}
          data-testid="podium-scene-2"
          className={`absolute top-12 sm:top-14 right-3 sm:right-4 max-w-[54%] text-right ${
            reducedMotion ? 'opacity-85' : ''
          }`}
        >
          <p
            className={`bva-gold-3d-surface font-extrabold leading-[1.22] ${typo.fontClass} ${typo.scene2Size}`}
          >
            {s2.words.map((word, idx) => (
              <span key={`${s2.id}-${idx}`} data-word className="inline-block ml-1.5">
                {word}
              </span>
            ))}
          </p>
        </div>

        {/* SCENE 3 (40–60%): Background Z-depth golden ribbon framing behind Dada's shoulders */}
        <div
          ref={scene3Ref}
          data-testid="podium-scene-3"
          className={`absolute top-[28%] sm:top-[29%] inset-x-3 text-center ${
            reducedMotion ? 'opacity-80' : ''
          }`}
        >
          <p
            className={`bva-gold-3d-extrude font-black leading-[1.2] ${typo.fontClass} ${typo.scene3Size}`}
          >
            {s3.words.map((word, idx) => (
              <span key={`${s3.id}-${idx}`} data-word className="inline-block mx-1">
                {word}
              </span>
            ))}
          </p>
        </div>

        {/* SCENE 4 (60–80%): Glides behind the wooden podium silhouette using true alpha occlusion */}
        <div
          ref={scene4Ref}
          data-testid="podium-scene-4"
          className={`absolute top-[52%] sm:top-[53%] inset-x-2 text-center ${
            reducedMotion ? 'opacity-75' : ''
          }`}
        >
          <p
            className={`bva-gold-3d-extrude font-black leading-[1.22] ${typo.fontClass} ${typo.scene4Size}`}
          >
            {s4.words.map((word, idx) => (
              <span key={`${s4.id}-${idx}`} data-word className="inline-block mx-1">
                {word}
              </span>
            ))}
          </p>
        </div>
      </div>

      {/* LAYER 2 (z-20): UNMODIFIED DOMINANT FOREGROUND PHOTOGRAPH — Kshitij Thakur Dada at Wooden Podium */}
      <div className="relative z-20 w-full flex justify-center items-end pt-10 sm:pt-12 pointer-events-none">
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
          className="w-[82%] sm:w-[78%] max-w-[335px] h-auto object-contain drop-shadow-[0_22px_36px_rgba(56,12,22,0.26)]"
        />

        {/* Subtle warm golden light reflection across the lower wooden podium ONLY (never face/hands!) */}
        <div
          ref={podiumSheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-[16%] h-[42%] opacity-0 mix-blend-soft-light"
          style={{
            background:
              'linear-gradient(112deg, transparent 15%, rgba(255, 243, 222, 0.72) 48%, rgba(216, 173, 88, 0.55) 56%, transparent 82%)'
          }}
        />
      </div>

      {/* LAYER 3 (z-30, STRICTLY OVER LOWER WOODEN PODIUM BASE — NEVER COVERING FACE, MIC OR HANDS) */}
      <div
        ref={scene5Ref}
        data-testid="podium-scene-5"
        className="pointer-events-none absolute bottom-10 sm:bottom-11 inset-x-3 z-30 text-center [transform-style:preserve-3d]"
      >
        <div className="relative inline-block max-w-full px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#380C16]/84 via-[#260710]/88 to-[#1B050B]/90 border border-[#FFD77A]/60 shadow-[0_14px_30px_rgba(56,12,22,0.52)] backdrop-blur-[2px] overflow-hidden">
          {/* Scroll-synchronized golden specular light sweep */}
          <div
            ref={sweepRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/3 w-2/3 opacity-0"
            style={{
              background:
                'linear-gradient(105deg, transparent 0%, rgba(255, 243, 222, 0.62) 48%, rgba(255, 215, 122, 0.35) 58%, transparent 100%)'
            }}
          />
          <p
            className={`relative z-10 bva-gold-3d-hero font-black leading-[1.16] ${typo.fontClass} ${typo.scene5Size}`}
          >
            {s5.words.map((word, idx) => (
              <span key={`${s5.id}-${idx}`} data-word className="inline-block mx-1">
                {word}
              </span>
            ))}
          </p>
        </div>
      </div>

      {/* Subtle Scroll-Phase Progress Dots at Bottom Edge (Reflects Active Phase 1..5 in Current Language) */}
      <div
        aria-hidden="true"
        className="absolute bottom-2.5 inset-x-4 z-30 flex items-center justify-center gap-1.5 pointer-events-none"
      >
        {scenes.map((sc, idx) => (
          <span
            key={sc.id}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              idx === activePhaseIdx
                ? 'w-7 bg-[#FFD77A] shadow-[0_0_8px_rgba(255,215,122,0.9)]'
                : idx < activePhaseIdx
                ? 'w-2.5 bg-[#D8AD58]'
                : 'w-2 bg-[#380C16]/35'
            }`}
          />
        ))}
      </div>
    </div>
  );
};
