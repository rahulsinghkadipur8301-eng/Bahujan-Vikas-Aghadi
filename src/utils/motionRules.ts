import { RouteId } from '../data/dossier/types';

export interface MotionPreferences {
  reduced: boolean;
  routeDuration: number;
  routeY: number;
  cardDuration: number;
  cardY: number;
  cardStagger: number;
  parallaxShift: number;
}

export interface ScrollTargetGuardInput {
  isInsideHero: boolean;
  isInsidePodiumShowcase: boolean;
  isInsideNagarsevakRoster: boolean;
  isStickyElement: boolean;
  hasStickyDescendant: boolean;
}

/**
 * Deterministic key used to trigger GSAP <main> route fade-in and refresh ScrollTrigger
 * whenever the active route or sub-tab changes.
 */
export function buildRouteTransitionKey(route: RouteId, subTab?: string): string {
  return subTab ? `${route}:${subTab}` : route;
}

/**
 * Calibrates cinematic GSAP transition & scroll-animation parameters for desktop,
 * mobile, and prefers-reduced-motion accessibility settings.
 */
export function resolveMotionPreferences(
  prefersReducedMotion: boolean,
  isMobileViewport: boolean
): MotionPreferences {
  if (prefersReducedMotion) {
    return {
      reduced: true,
      routeDuration: 0,
      routeY: 0,
      cardDuration: 0,
      cardY: 0,
      cardStagger: 0,
      parallaxShift: 0
    };
  }

  if (isMobileViewport) {
    return {
      reduced: false,
      routeDuration: 0.36,
      routeY: 8,
      cardDuration: 0.52,
      cardY: 18,
      cardStagger: 0.045,
      parallaxShift: 6
    };
  }

  return {
    reduced: false,
    routeDuration: 0.46,
    routeY: 12,
    cardDuration: 0.68,
    cardY: 26,
    cardStagger: 0.06,
    parallaxShift: 12
  };
}

/**
 * Protects sticky elements, the hero first-paint region, and self-orchestrated
 * interactive zones (Kshitij 3D podium & 70-card Nagarsevak roster) from conflicting transforms.
 */
export function shouldSkipScrollRevealElement(input: ScrollTargetGuardInput): boolean {
  return (
    input.isInsideHero ||
    input.isInsidePodiumShowcase ||
    input.isInsideNagarsevakRoster ||
    input.isStickyElement ||
    input.hasStickyDescendant
  );
}
