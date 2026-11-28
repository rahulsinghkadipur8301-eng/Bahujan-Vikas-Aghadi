import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, MapPin } from 'lucide-react';
import { Lang, RouteId } from '../data/dossier/types';
import {
  HERO_COPY,
  HERO_ENTRANCE_TIMELINE,
  getLocalizedHeroText
} from '../utils/heroConfig';
import { HeroAtmosphere } from './HeroAtmosphere';

const HERO_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface HeroProps {
  currentLang: Lang;
  onNavigate: (route: RouteId, subTab?: string, originSectionId?: string) => void;
}

/**
 * Refined Minimalist 3-Zone Leadership Hero:
 * - Preserves exact original photograph (/bva_leaders_clean.png) with Kshitij Thakur (Left) & Hitendra Thakur (Right)
 * - Soft blue-grey + warm ivory atmospheric backdrop separates white clothing naturally without cutout halos
 * - Zero React state updates on scroll: GPU-composited MotionValue parallax via useScroll + useTransform
 * - Coordinated 1.1–1.35s staggered entrance respecting prefers-reduced-motion
 */
export const Hero: React.FC<HeroProps> = ({ currentLang, onNavigate }) => {
  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });

  // Subtle GPU-composited scroll parallax (only a few pixels; zero React re-renders)
  const lightY = useTransform(scrollYProgress, [0, 1], [0, 16]);
  const contourY = useTransform(scrollYProgress, [0, 1], [0, -18]);
  const bgOpacity = useTransform(scrollYProgress, [0, 0.85, 1], [1, 0.86, 0.72]);
  const photoY = useTransform(scrollYProgress, [0, 1], [0, -8]);
  const photoScale = useTransform(scrollYProgress, [0, 1], [1, 0.992]);

  const T = HERO_ENTRANCE_TIMELINE;
  const phaseTransition = (phase: { delay: number; duration: number }) =>
    prefersReducedMotion
      ? { duration: 0 }
      : { delay: phase.delay, duration: phase.duration, ease: HERO_EASE };

  const regionEyebrow = getLocalizedHeroText(HERO_COPY.regionEyebrow, currentLang);
  const kshitij = HERO_COPY.kshitij;
  const hitendra = HERO_COPY.hitendra;
  const caption = getLocalizedHeroText(HERO_COPY.caption, currentLang);
  const ctaDiscover = getLocalizedHeroText(HERO_COPY.ctaDiscover, currentLang);
  const ctaJourney = getLocalizedHeroText(HERO_COPY.ctaJourney, currentLang);

  return (
    <section
      ref={heroRef}
      id="hero"
      className="relative w-full bg-transparent overflow-hidden pt-3 sm:pt-4 lg:pt-5 pb-5 sm:pb-6 select-none"
    >
      {/* 5-Layer Minimalist Atmospheric Background (Warm Ivory + Blue-Grey Photo Separation + Royal-Blue Contours) */}
      <HeroAtmosphere
        lightY={lightY}
        contourY={contourY}
        bgOpacity={bgOpacity}
        reducedMotion={prefersReducedMotion}
      />

      {/* MOBILE & TABLET LAYOUT (< lg) — Optimised Above-the-Fold Portrait + Paired Cards + Accessible CTAs */}
      <div className="lg:hidden w-full max-w-lg mx-auto px-3.5 sm:px-5 relative z-10 flex flex-col items-center">
        <motion.p
          initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={phaseTransition(T.eyebrow)}
          className="text-[9.5px] min-[375px]:text-[10px] font-bold tracking-[0.15em] min-[375px]:tracking-[0.18em] uppercase text-[#0A1B42]/92 text-center mb-1 font-display"
        >
          {regionEyebrow}
        </motion.p>

        {/* Preserved Central Original Photograph — Faces 100% Clear & Uncropped */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={phaseTransition(T.portrait)}
          className="w-full relative flex items-end justify-center"
        >
          <img
            src="/bva_leaders_clean.png"
            alt="Kshitij Thakur (Dada) and Hitendra Thakur (Appa) — Bahujan Vikas Aaghadi"
            className="w-full h-auto max-h-[205px] min-[375px]:max-h-[232px] sm:max-h-[310px] object-contain object-bottom relative z-10 drop-shadow-[0_10px_20px_rgba(10,27,66,0.09)]"
            loading="eager"
          />
        </motion.div>

        {/* Bottom Photograph Caption */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={phaseTransition(T.caption)}
          className="w-full border-t border-[#0A1B42]/14 pt-1.5 mt-1 text-center"
        >
          <p className="text-[11px] sm:text-xs font-semibold text-[#0A1B42]/88 tracking-[0.015em] font-marathi leading-snug">
            {caption}
          </p>
        </motion.div>

        {/* Preserved Left-to-Right Spatial Pairing: Kshitij (Left) & Hitendra (Right) */}
        <div className="w-full grid grid-cols-2 gap-2 sm:gap-3 mt-2.5 items-stretch">
          <motion.button
            type="button"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.familiarName)}
            onClick={() => onNavigate('leadership', 'kshitij-thakur', 'home-hero')}
            className="p-2.5 min-[375px]:p-3 sm:p-3.5 rounded-xl bg-white border border-[#0A1B42]/14 hover:border-[#073997]/45 text-left cursor-pointer active:scale-[0.99] transition-all flex flex-col justify-between shadow-[0_2px_10px_rgba(10,27,66,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] min-w-0"
          >
            <div className="min-w-0">
              <p className="text-[8px] min-[375px]:text-[9px] sm:text-[10px] font-bold text-[#073997] uppercase tracking-[0.06em] min-[375px]:tracking-[0.1em] sm:tracking-[0.14em] font-display leading-tight">
                {getLocalizedHeroText(kshitij.eyebrow, currentLang)}
              </p>
              <div className="w-7 sm:w-10 h-[2px] bg-gradient-to-r from-[#D4A000] to-[#073997] rounded-full mt-1 mb-1.5" />
              <h2 className="text-[13.5px] min-[375px]:text-[15.5px] sm:text-[18px] font-black text-[#0A1B42] leading-[1.08] font-display tracking-tight break-words">
                {kshitij.displayFirst}{' '}
                <span className="text-[#073997] block sm:inline">{kshitij.displayLast}</span>
              </h2>
              <p className="text-[10.5px] min-[375px]:text-[11.5px] sm:text-xs font-bold text-[#0A1B42] font-marathi mt-1 leading-tight">
                {getLocalizedHeroText(kshitij.familiarName, currentLang)}
              </p>
              <p className="text-[10px] min-[375px]:text-[10.5px] sm:text-[11.5px] font-semibold text-[#1E3A6D] mt-0.5 leading-snug">
                {getLocalizedHeroText(kshitij.credential, currentLang)}
              </p>
            </div>
            <p className="text-[10.5px] min-[375px]:text-[11.5px] sm:text-[12px] text-[#334155] leading-[1.42] mt-1.5">
              {getLocalizedHeroText(kshitij.description, currentLang)}
            </p>
          </motion.button>

          <motion.button
            type="button"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.credential)}
            onClick={() => onNavigate('leadership', 'hitendra-thakur', 'home-hero')}
            className="p-2.5 min-[375px]:p-3 sm:p-3.5 rounded-xl bg-white border border-[#0A1B42]/14 hover:border-[#073997]/45 text-left cursor-pointer active:scale-[0.99] transition-all flex flex-col justify-between shadow-[0_2px_10px_rgba(10,27,66,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] min-w-0"
          >
            <div className="min-w-0">
              <p className="text-[8px] min-[375px]:text-[9px] sm:text-[10px] font-bold text-[#9B7400] uppercase tracking-[0.06em] min-[375px]:tracking-[0.1em] sm:tracking-[0.14em] font-display leading-tight">
                {getLocalizedHeroText(hitendra.eyebrow, currentLang)}
              </p>
              <div className="w-7 sm:w-10 h-[2px] bg-gradient-to-r from-[#073997] via-[#B68B12] to-[#D4A000] rounded-full mt-1 mb-1.5" />
              <h2 className="text-[13.5px] min-[375px]:text-[15.5px] sm:text-[18px] font-black text-[#0A1B42] leading-[1.08] font-display tracking-tight break-words">
                {hitendra.displayFirst}{' '}
                <span className="text-[#073997] block sm:inline">{hitendra.displayLast}</span>
              </h2>
              <p className="text-[10.5px] min-[375px]:text-[11.5px] sm:text-xs font-bold text-[#0A1B42] font-marathi mt-1 leading-tight">
                {getLocalizedHeroText(hitendra.familiarName, currentLang)}
              </p>
              <p className="text-[10px] min-[375px]:text-[10.5px] sm:text-[11.5px] font-semibold text-[#1E3A6D] mt-0.5 leading-snug">
                {getLocalizedHeroText(hitendra.credential, currentLang)}
              </p>
            </div>
            <p className="text-[10.5px] min-[375px]:text-[11.5px] sm:text-[12px] text-[#334155] leading-[1.42] mt-1.5">
              {getLocalizedHeroText(hitendra.description, currentLang)}
            </p>
          </motion.button>
        </div>

        {/* Matched Thumb-Friendly Mobile CTAs — Stack Cleanly Below 360px, Paired 2-Col Above */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={phaseTransition(T.cta)}
          className="w-full grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 sm:gap-3 mt-2.5"
        >
          <button
            type="button"
            onClick={() => onNavigate('explore', undefined, 'home-hero')}
            className="group w-full py-2.5 px-3 sm:px-5 min-h-[46px] bg-white hover:bg-[#FCFBF7] text-[#073997] border border-[#B8C5DB] hover:border-[#073997]/70 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.05em] sm:tracking-[0.09em] rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer transition-all duration-200 shadow-[0_2px_8px_rgba(10,27,66,0.05)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F3] text-center leading-tight"
          >
            <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#073997] shrink-0" />
            <span>{ctaDiscover}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('about', 'timeline', 'home-hero')}
            className="group w-full py-2.5 px-3 sm:px-5 min-h-[46px] bg-[#FFF033] hover:bg-[#F5E414] text-[#0A1B42] border border-[#0A1B42]/20 hover:border-[#0A1B42]/45 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.05em] sm:tracking-[0.09em] rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer transition-all duration-200 shadow-[0_2px_10px_rgba(10,27,66,0.08)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F3] text-center leading-tight"
          >
            <span>{ctaJourney}</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0A1B42] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </motion.div>
      </div>

      {/* DESKTOP 3-ZONE BALANCED COMPOSITION (>= lg) — Preserves Exact Footprint & Symmetry */}
      <div className="hidden lg:flex bva-container-wide relative z-10 items-center justify-between min-h-[min(560px,calc(100dvh-148px))] gap-4 xl:gap-6">
        {/* LEFT ZONE: KSHITIJ THAKUR (DADA) */}
        <div className="w-[300px] xl:w-[348px] 2xl:w-[396px] shrink-0 flex flex-col justify-center text-left space-y-3 z-20">
          {/* Upper Regional Label */}
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.eyebrow)}
            className="text-[10.5px] xl:text-[11px] font-bold uppercase tracking-[0.19em] text-[#073997] font-display leading-snug"
          >
            {getLocalizedHeroText(kshitij.eyebrow, currentLang)}
          </motion.p>

          {/* Minimal Gold/Blue Accent Line — Delicate Left-to-Right Reveal */}
          <motion.div
            initial={prefersReducedMotion ? false : { scaleX: 0, opacity: 0.4 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={phaseTransition(T.accentLine)}
            style={{ transformOrigin: 'left center' }}
            className="w-16 h-[2.5px] bg-gradient-to-r from-[#D4A000] via-[#B68B12] to-[#073997] rounded-full"
          />

          {/* Masked Two-Line Display Heading + Familiar Name */}
          <button
            type="button"
            onClick={() => onNavigate('leadership', 'kshitij-thakur', 'home-hero')}
            className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF9F3] rounded-lg"
          >
            <h2 className="text-[40px] xl:text-[48px] 2xl:text-[52px] font-black text-[#0A1B42] font-display tracking-[-0.025em] leading-[0.96] uppercase group-hover:text-[#073997] transition-colors">
              <span className="block overflow-hidden py-[1px]">
                <motion.span
                  initial={prefersReducedMotion ? false : { y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={phaseTransition(T.heading)}
                  className="block"
                >
                  {kshitij.displayFirst}
                </motion.span>
              </span>
              <span className="block overflow-hidden py-[1px] text-[#073997]">
                <motion.span
                  initial={prefersReducedMotion ? false : { y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={phaseTransition({
                    delay: T.heading.delay + 0.08,
                    duration: T.heading.duration
                  })}
                  className="block"
                >
                  {kshitij.displayLast}
                </motion.span>
              </span>
            </h2>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={phaseTransition(T.familiarName)}
              className="text-[16px] xl:text-[17.5px] font-bold text-[#0A1B42] font-marathi mt-2 leading-snug"
            >
              {getLocalizedHeroText(kshitij.familiarName, currentLang)}
            </motion.p>
          </button>

          {/* Credential Line */}
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.credential)}
            className="text-[12.5px] xl:text-[13px] font-bold text-[#102857] tracking-[0.015em] min-h-[24px] flex items-center"
          >
            {getLocalizedHeroText(kshitij.credential, currentLang)}
          </motion.p>

          {/* Refined Concise 3-Line Description */}
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.description)}
            className="text-[14px] xl:text-[14.25px] leading-[1.64] text-[#1E293B] font-medium max-w-[300px] xl:max-w-[344px] min-h-[72px]"
          >
            {getLocalizedHeroText(kshitij.description, currentLang)}
          </motion.p>

          {/* Left CTA Button — Matching Height, Radius, Padding & Hover Micro-Interaction */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.cta)}
            className="pt-2 flex items-center"
          >
            <button
              type="button"
              onClick={() => onNavigate('explore', undefined, 'home-hero')}
              className="group inline-flex items-center justify-center gap-2.5 px-6 py-3 min-h-[48px] bg-white hover:bg-[#FCFBF7] text-[#073997] text-[12px] font-extrabold uppercase tracking-[0.09em] rounded-xl border border-[#B8C5DB] hover:border-[#073997]/70 shadow-[0_2px_8px_rgba(10,27,66,0.05)] hover:shadow-[0_8px_20px_rgba(7,57,151,0.11)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F3]"
            >
              <MapPin className="w-4 h-4 text-[#073997] shrink-0 transition-transform duration-200 group-hover:scale-105" />
              <span>{ctaDiscover}</span>
            </button>
          </motion.div>
        </div>

        {/* CENTER ZONE: Authentic Unobstructed Joint Leadership Photograph */}
        <div className="flex-1 flex flex-col items-center justify-end relative z-10 min-w-0">
          {/* Regional Eyebrow with Hairline Accents */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.eyebrow)}
            className="mb-1.5 flex items-center gap-3 text-[10.5px] font-extrabold uppercase tracking-[0.24em] text-[#0A1B42]/92 font-display"
          >
            <motion.span
              initial={prefersReducedMotion ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={phaseTransition(T.accentLine)}
              style={{ transformOrigin: 'left center' }}
              className="w-10 h-px bg-gradient-to-r from-transparent to-[#C99A00]"
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">{regionEyebrow}</span>
            <motion.span
              initial={prefersReducedMotion ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={phaseTransition(T.accentLine)}
              style={{ transformOrigin: 'left center' }}
              className="w-10 h-px bg-gradient-to-l from-transparent to-[#C99A00]"
              aria-hidden="true"
            />
          </motion.div>

          {/* Original Photograph — Stable & Grounded with Subtle Scroll Parallax */}
          <motion.div
            style={prefersReducedMotion ? undefined : { y: photoY, scale: photoScale }}
            className="relative z-10 w-full flex items-end justify-center"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={phaseTransition(T.portrait)}
              className="w-full flex items-end justify-center"
            >
              <img
                src="/bva_leaders_clean.png"
                alt="Kshitij Thakur (Dada) and Hitendra Thakur (Appa) — Bahujan Vikas Aaghadi"
                className="w-auto h-auto max-h-[470px] lg:max-h-[540px] xl:max-h-[600px] 2xl:max-h-[645px] object-contain object-bottom drop-shadow-[0_14px_26px_rgba(10,27,66,0.10)]"
                loading="eager"
              />
            </motion.div>
          </motion.div>

          {/* Single Centered Bottom Photograph Caption Under Thin Refined Divider */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.caption)}
            className="mt-2.5 text-center border-t border-[#0A1B42]/16 pt-2.5 px-6 flex flex-col items-center"
          >
            <p className="text-[12.5px] xl:text-[13.5px] font-bold tracking-[0.02em] text-[#0A1B42] font-marathi">
              {caption}
            </p>
          </motion.div>
        </div>

        {/* RIGHT ZONE: HITENDRA THAKUR (APPA) */}
        <div className="w-[300px] xl:w-[348px] 2xl:w-[396px] shrink-0 flex flex-col justify-center text-right space-y-3 z-20">
          {/* Upper Regional Label */}
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.eyebrow)}
            className="text-[10.5px] xl:text-[11px] font-bold uppercase tracking-[0.19em] text-[#9B7400] font-display leading-snug"
          >
            {getLocalizedHeroText(hitendra.eyebrow, currentLang)}
          </motion.p>

          {/* Minimal Gold/Blue Accent Line — Delicate Left-to-Right Reveal */}
          <motion.div
            initial={prefersReducedMotion ? false : { scaleX: 0, opacity: 0.4 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={phaseTransition(T.accentLine)}
            style={{ transformOrigin: 'left center' }}
            className="w-16 h-[2.5px] bg-gradient-to-r from-[#073997] via-[#B68B12] to-[#D4A000] rounded-full ml-auto"
          />

          {/* Masked Two-Line Display Heading + Familiar Name */}
          <button
            type="button"
            onClick={() => onNavigate('leadership', 'hitendra-thakur', 'home-hero')}
            className="text-right group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FAF9F3] rounded-lg ml-auto block"
          >
            <h1 className="text-[40px] xl:text-[48px] 2xl:text-[52px] font-black text-[#0A1B42] font-display tracking-[-0.025em] leading-[0.96] uppercase group-hover:text-[#073997] transition-colors">
              <span className="block overflow-hidden py-[1px]">
                <motion.span
                  initial={prefersReducedMotion ? false : { y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={phaseTransition(T.heading)}
                  className="block"
                >
                  {hitendra.displayFirst}
                </motion.span>
              </span>
              <span className="block overflow-hidden py-[1px] text-[#073997]">
                <motion.span
                  initial={prefersReducedMotion ? false : { y: '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  transition={phaseTransition({
                    delay: T.heading.delay + 0.08,
                    duration: T.heading.duration
                  })}
                  className="block"
                >
                  {hitendra.displayLast}
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={phaseTransition(T.familiarName)}
              className="text-[16px] xl:text-[17.5px] font-bold text-[#0A1B42] font-marathi mt-2 leading-snug"
            >
              {getLocalizedHeroText(hitendra.familiarName, currentLang)}
            </motion.p>
          </button>

          {/* Credential Line */}
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.credential)}
            className="text-[12.5px] xl:text-[13px] font-bold text-[#102857] tracking-[0.015em] min-h-[24px] flex items-center justify-end"
          >
            {getLocalizedHeroText(hitendra.credential, currentLang)}
          </motion.p>

          {/* Refined Concise 3-Line Description (Right-Aligned) */}
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.description)}
            className="text-[14px] xl:text-[14.25px] leading-[1.64] text-[#1E293B] font-medium max-w-[300px] xl:max-w-[344px] ml-auto min-h-[72px]"
          >
            {getLocalizedHeroText(hitendra.description, currentLang)}
          </motion.p>

          {/* Right CTA Button — Matched Geometry, BVA Yellow Surface, Directional Arrow Glide */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={phaseTransition(T.cta)}
            className="pt-2 flex justify-end"
          >
            <button
              type="button"
              onClick={() => onNavigate('about', 'timeline', 'home-hero')}
              className="group inline-flex items-center justify-center gap-2.5 px-6 py-3 min-h-[48px] bg-[#FFF033] hover:bg-[#F5E414] text-[#0A1B42] border border-[#0A1B42]/20 hover:border-[#0A1B42]/45 text-[12px] font-extrabold uppercase tracking-[0.09em] rounded-xl shadow-[0_2px_10px_rgba(10,27,66,0.08)] hover:shadow-[0_8px_20px_rgba(10,27,66,0.13)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#073997] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F3]"
            >
              <span>{ctaJourney}</span>
              <ArrowRight className="w-4 h-4 text-[#0A1B42] shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
