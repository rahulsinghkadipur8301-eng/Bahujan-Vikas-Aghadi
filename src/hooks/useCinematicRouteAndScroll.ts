import { RefObject, useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  resolveMotionPreferences,
  shouldSkipScrollRevealElement
} from '../utils/motionRules';

gsap.registerPlugin(ScrollTrigger);

function isElementStickyOrHasStickyChild(el: HTMLElement): {
  isStickyElement: boolean;
  hasStickyDescendant: boolean;
} {
  const computed = window.getComputedStyle(el);
  const className = typeof el.className === 'string' ? el.className : '';
  const isStickyElement = computed.position === 'sticky' || /\bsticky\b/.test(className);
  const hasStickyDescendant = Boolean(
    el.querySelector(
      '.sticky, [class*="sticky"], [data-kshitij-track], [data-testid="kshitij-dada-side-panel"], [data-testid="kshitij-podium-3d-stage"], [data-testid="nagarsevak-directory"], [data-testid="nagarsevak-sticky-controls"]'
    )
  );
  return { isStickyElement, hasStickyDescendant };
}

/**
 * Orchestrates:
 * 1. Subtle cinematic GSAP fade-in on <main> whenever the route changes (clearing transform on settle so position:sticky never breaks).
 * 2. Rich GSAP ScrollTrigger scroll animations across sections:
 *    - Scroll-scrubbed ornamental section dividers (.bva-section-divider)
 *    - Batched staggered lift-in reveals for cards/articles/content panels below the fold
 *    - Subtle scroll-scrubbed vertical parallax on editorial media frames
 */
export function useCinematicRouteAndScroll(
  mainRef: RefObject<HTMLElement | null>,
  routeTransitionKey: string
) {
  useEffect(() => {
    const mainEl = mainRef.current;
    if (!mainEl || typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;
    const prefs = resolveMotionPreferences(prefersReduced, isMobile);

    mainEl.setAttribute('data-transition-key', routeTransitionKey);

    if (prefs.reduced) {
      gsap.set(mainEl, { clearProps: 'all' });
      mainEl.setAttribute('data-transition-state', 'settled');
      ScrollTrigger.refresh();
      return;
    }

    let refreshTimer = 0;

    const ctx = gsap.context(() => {
      // 1. Subtle cinematic GSAP fade-in on <main> for route changes
      mainEl.setAttribute('data-transition-state', 'animating');
      gsap.fromTo(
        mainEl,
        { opacity: 0, y: prefs.routeY, willChange: 'opacity, transform' },
        {
          opacity: 1,
          y: 0,
          duration: prefs.routeDuration,
          ease: 'power2.out',
          clearProps: 'transform,willChange',
          overwrite: 'auto',
          onComplete: () => {
            mainEl.setAttribute('data-transition-state', 'settled');
            ScrollTrigger.refresh();
          }
        }
      );

      // 2. Scroll-scrubbed ornamental divider line-draw animation
      const dividers = gsap.utils.toArray<HTMLElement>('.bva-section-divider', mainEl);
      dividers.forEach((divider) => {
        gsap.fromTo(
          divider,
          { scaleX: 0.14, opacity: 0.2, transformOrigin: 'center center' },
          {
            scaleX: 1,
            opacity: 1,
            ease: 'none',
            clearProps: 'willChange',
            scrollTrigger: {
              trigger: divider,
              start: 'top 95%',
              end: 'top 66%',
              scrub: 0.45
            }
          }
        );
      });

      // 3. Batched staggered card & editorial content scroll reveals (sticky-safe)
      const rawCandidates = gsap.utils.toArray<HTMLElement>(
        'article, .bva-editorial-card, .bva-scroll-reveal, section.bva-section > .bva-container > .grid > div, section.bva-section > .bva-container > .space-y-6 > .grid > div, section.bva-section > .bva-container > .space-y-8 > .grid > div',
        mainEl
      );

      const uniqueSeen = new Set<HTMLElement>();
      const revealTargets: HTMLElement[] = [];
      const foldLine = window.innerHeight * 0.92;

      for (const el of rawCandidates) {
        if (uniqueSeen.has(el)) continue;
        uniqueSeen.add(el);

        // Avoid double-animating nested candidates
        if (el.parentElement && uniqueSeen.has(el.parentElement)) continue;

        const { isStickyElement, hasStickyDescendant } = isElementStickyOrHasStickyChild(el);
        const skip = shouldSkipScrollRevealElement({
          isInsideHero: Boolean(el.closest('#hero')),
          isInsidePodiumShowcase: Boolean(
            el.matches('[data-kshitij-track]') ||
              el.closest(
                '[data-kshitij-track], [data-testid="kshitij-dada-side-panel"], [data-testid="kshitij-podium-3d-stage"]'
              )
          ),
          isInsideNagarsevakRoster: Boolean(
            el.closest('#nagarsevak-roster, [data-testid="nagarsevak-directory"], #bva-membership')
          ),
          isStickyElement,
          hasStickyDescendant
        });
        if (skip) continue;

        // Keep above-the-fold elements crisp on first paint; animate everything entering on scroll
        const rect = el.getBoundingClientRect();
        if (rect.top <= foldLine) continue;

        revealTargets.push(el);
      }

      if (revealTargets.length > 0) {
        gsap.set(revealTargets, {
          opacity: 0,
          y: prefs.cardY,
          scale: 0.985
        });

        ScrollTrigger.batch(revealTargets, {
          start: 'top 89%',
          once: false,
          onEnter: (batch) => {
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: prefs.cardDuration,
              stagger: prefs.cardStagger,
              ease: 'power3.out',
              overwrite: true,
              clearProps: 'transform,willChange'
            });
          },
          onEnterBack: (batch) => {
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: prefs.cardDuration * 0.78,
              stagger: prefs.cardStagger * 0.6,
              ease: 'power2.out',
              overwrite: true,
              clearProps: 'transform,willChange'
            });
          }
        });
      }

      // 4. Subtle scroll-scrubbed depth parallax on non-sticky featured visual frames
      const mediaFrames = gsap.utils.toArray<HTMLElement>(
        '[data-scroll-parallax], section.bva-section figure img',
        mainEl
      );
      mediaFrames.forEach((frame) => {
        if (
          frame.closest('#hero') ||
          frame.closest('[data-testid="kshitij-podium-3d-showcase"]') ||
          frame.closest('#nagarsevak-roster')
        ) {
          return;
        }
        gsap.fromTo(
          frame,
          { y: -prefs.parallaxShift },
          {
            y: prefs.parallaxShift,
            ease: 'none',
            scrollTrigger: {
              trigger: frame,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.85
            }
          }
        );
      });
    }, mainEl);

    // Secondary ScrollTrigger refresh after images/fonts settle on newly mounted route
    refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 320);

    return () => {
      window.clearTimeout(refreshTimer);
      ctx.revert();
    };
  }, [mainRef, routeTransitionKey]);
}
