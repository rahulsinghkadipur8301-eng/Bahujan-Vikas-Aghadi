export type BvaFlowChapterId =
  | 'hero'
  | 'about'
  | 'leadership'
  | 'history'
  | 'development'
  | 'explore'
  | 'closing';

export interface BvaChapterAnchor {
  id: BvaFlowChapterId;
  /** Normalized scroll position [0..1] where this chapter reaches its signature composition */
  progress: number;
}

export interface BvaWhistleFlowInput {
  scrollProgress: number;
  viewportWidth: number;
  viewportHeight: number;
  /** Optional dynamically measured DOM section progress anchors (sorted ascending 0..1) */
  chapterAnchors?: BvaChapterAnchor[];
  /** Normalized mouse parallax [-1..1] */
  pointerX?: number;
  /** Normalized mouse parallax [-1..1] */
  pointerY?: number;
  /** Continuous elapsed time in seconds for gentle idle float when stationary */
  elapsedTime?: number;
  reducedMotion?: boolean;
}

export interface BvaWhistleFlowState {
  activeChapter: BvaFlowChapterId;
  scrollProgress: number;
  whistlePosition: [number, number, number];
  whistleRotation: [number, number, number];
  whistleScale: number;
  /** Controls depth-recession softness in content-heavy sections (Leadership / Explore) */
  presenceOpacity: number;
  cameraPosition: [number, number, number];
  cameraLookAt: [number, number, number];
  /** Royal-blue & golden-yellow flowing regional paths */
  ribbonEnergy: number;
  ribbonSpread: number;
  ribbonStretch: number;
  /** Transforms flowing lines into crisp horizontal timeline progression tracks during History */
  timelineMode: number;
  /** Vasai–Virar–Nalasopara–Palghar coastal & topographic contour layer opacity (peaks in Explore) */
  contourOpacity: number;
  /** Verified regional location nodes & connectivity corridor visibility */
  regionalNodeOpacity: number;
  /** Civic & community connected network + concentric unity rings (shines in About, Leadership, Closing) */
  networkScale: number;
  networkOpacity: number;
  /** Architectural infrastructure wireframes — bridges, roads, rail, civic silhouettes (peaks in Development) */
  infrastructureOpacity: number;
  infrastructureFlow: number;
  /** Legacy alias kept aligned with networkScale/networkOpacity */
  orbitalScale: number;
  orbitalOpacity: number;
  /** Restrained golden-yellow & deep navy-blue atmospheric light particles */
  particleIntensity: number;
  lightWarmth: number;
  /** Estimated visual width ratio of whistle relative to viewport width */
  estimatedViewportWidthRatio: number;
}

export type Bva3DQualityTier = 'high' | 'balanced' | 'mobile' | 'software' | 'reduced';

export interface Bva3DPerformanceProfile {
  tier: Bva3DQualityTier;
  enabled: boolean;
  dpr: number;
  antialias: boolean;
  useOpticalTransmission: boolean;
  isSoftwareGl: boolean;
  ribbonCount: number;
  ribbonSegments: number;
  contourCount: number;
  networkNodeCount: number;
  particleCount: number;
  orbitalRingCount: number;
  wireframeDetail: 'low' | 'full';
  frameIntervalMs: number;
}

export interface Bva3DProfileInput {
  viewportWidth: number;
  devicePixelRatio: number;
  hardwareConcurrency?: number;
  prefersReducedMotion: boolean;
  webglAvailable: boolean;
  isSoftwareGl: boolean;
}

interface ChapterKeyframe {
  id: BvaFlowChapterId;
  defaultProgress: number;
  whistlePos: [number, number, number];
  whistleRot: [number, number, number];
  whistleScale: number;
  presenceOpacity: number;
  cameraPos: [number, number, number];
  cameraLookAt: [number, number, number];
  ribbonEnergy: number;
  ribbonSpread: number;
  ribbonStretch: number;
  timelineMode: number;
  contourOpacity: number;
  regionalNodeOpacity: number;
  networkScale: number;
  networkOpacity: number;
  infrastructureOpacity: number;
  infrastructureFlow: number;
  particleIntensity: number;
  lightWarmth: number;
}

/**
 * Exact 7-Chapter Continuous BVA Political & Regional Identity Choreography:
 * 1. Hero: Golden-yellow whistle with deep navy-blue body detailing off-center, connected light trails + subtle regional network
 * 2. About BVA: Whistle glides toward center, concentric unity formations + outward blue & gold pathways + community nodes
 * 3. Leadership: Whistle recedes deeper in Z with softened presence; connected radial patterns frame leadership
 * 4. Party History: Whistle shifts cleanly to side; flowing paths transform into crisp horizontal timeline progression paths
 * 5. Development & Infrastructure: Strongest progress sequence — road/flyover/railway curves + bridge/school/hospital/water/sports wireframes
 * 6. Discover Vasai–Virar: Coastal & topographic contours + verified Vasai–Virar–Nalasopara–Palghar pathways peak; whistle shifts to calm edge
 * 7. Final Section / Footer: Golden whistle with navy-blue detailing returns prominently center-stage as lines converge
 */
export const BVA_FLOW_KEYFRAMES: readonly ChapterKeyframe[] = [
  {
    id: 'hero',
    defaultProgress: 0.0,
    whistlePos: [1.96, 0.36, -1.16],
    whistleRot: [0.11, -0.44, 0.05],
    whistleScale: 1.18,
    presenceOpacity: 0.92,
    cameraPos: [0.0, 0.12, 8.25],
    cameraLookAt: [0.22, 0.05, -0.45],
    ribbonEnergy: 0.92,
    ribbonSpread: 1.06,
    ribbonStretch: 1.0,
    timelineMode: 0.0,
    contourOpacity: 0.4,
    regionalNodeOpacity: 0.56,
    networkScale: 0.96,
    networkOpacity: 0.58,
    infrastructureOpacity: 0.14,
    infrastructureFlow: 0.4,
    particleIntensity: 0.72,
    lightWarmth: 0.96
  },
  {
    id: 'about',
    defaultProgress: 0.17,
    whistlePos: [-0.06, -0.22, -1.24],
    whistleRot: [0.08, 0.2, -0.04],
    whistleScale: 1.14,
    presenceOpacity: 0.86,
    cameraPos: [-0.22, 0.06, 8.15],
    cameraLookAt: [-0.04, -0.04, -0.65],
    ribbonEnergy: 1.0,
    ribbonSpread: 1.15,
    ribbonStretch: 1.08,
    timelineMode: 0.0,
    contourOpacity: 0.56,
    regionalNodeOpacity: 0.72,
    networkScale: 1.12,
    networkOpacity: 0.88,
    infrastructureOpacity: 0.22,
    infrastructureFlow: 0.5,
    particleIntensity: 0.78,
    lightWarmth: 0.92
  },
  {
    id: 'leadership',
    defaultProgress: 0.34,
    whistlePos: [-1.92, 0.12, -2.48],
    whistleRot: [0.05, 0.44, -0.06],
    whistleScale: 0.92,
    presenceOpacity: 0.52,
    cameraPos: [0.18, 0.04, 8.58],
    cameraLookAt: [-0.32, 0.02, -1.35],
    ribbonEnergy: 0.68,
    ribbonSpread: 1.24,
    ribbonStretch: 0.96,
    timelineMode: 0.08,
    contourOpacity: 0.42,
    regionalNodeOpacity: 0.52,
    networkScale: 1.34,
    networkOpacity: 0.94,
    infrastructureOpacity: 0.18,
    infrastructureFlow: 0.45,
    particleIntensity: 0.52,
    lightWarmth: 0.78
  },
  {
    id: 'history',
    defaultProgress: 0.51,
    whistlePos: [2.16, -0.1, -1.28],
    whistleRot: [0.1, -0.68, 0.05],
    whistleScale: 1.06,
    presenceOpacity: 0.76,
    cameraPos: [-0.3, -0.05, 8.28],
    cameraLookAt: [0.36, -0.04, -0.8],
    ribbonEnergy: 1.12,
    ribbonSpread: 0.86,
    ribbonStretch: 1.5,
    timelineMode: 0.96,
    contourOpacity: 0.46,
    regionalNodeOpacity: 0.64,
    networkScale: 1.06,
    networkOpacity: 0.54,
    infrastructureOpacity: 0.48,
    infrastructureFlow: 0.76,
    particleIntensity: 0.74,
    lightWarmth: 0.88
  },
  {
    id: 'development',
    defaultProgress: 0.68,
    whistlePos: [-2.42, -0.44, -1.32],
    whistleRot: [-0.05, 0.34, 0.1],
    whistleScale: 1.08,
    presenceOpacity: 0.78,
    cameraPos: [0.3, 0.14, 8.12],
    cameraLookAt: [-0.32, -0.04, -0.58],
    ribbonEnergy: 1.46,
    ribbonSpread: 1.32,
    ribbonStretch: 1.28,
    timelineMode: 0.12,
    contourOpacity: 0.64,
    regionalNodeOpacity: 0.86,
    networkScale: 1.2,
    networkOpacity: 0.82,
    infrastructureOpacity: 0.96,
    infrastructureFlow: 1.4,
    particleIntensity: 1.04,
    lightWarmth: 1.04
  },
  {
    id: 'explore',
    defaultProgress: 0.84,
    whistlePos: [-2.82, 0.34, -2.52],
    whistleRot: [0.07, 0.56, -0.05],
    whistleScale: 0.86,
    presenceOpacity: 0.48,
    cameraPos: [0.22, 0.1, 8.65],
    cameraLookAt: [-0.38, 0.06, -1.22],
    ribbonEnergy: 0.76,
    ribbonSpread: 1.38,
    ribbonStretch: 1.18,
    timelineMode: 0.0,
    contourOpacity: 0.96,
    regionalNodeOpacity: 0.98,
    networkScale: 1.26,
    networkOpacity: 0.44,
    infrastructureOpacity: 0.32,
    infrastructureFlow: 0.62,
    particleIntensity: 0.6,
    lightWarmth: 0.82
  },
  {
    id: 'closing',
    defaultProgress: 1.0,
    whistlePos: [0.0, -0.44, -0.82],
    whistleRot: [0.06, -0.18, 0.02],
    whistleScale: 1.26,
    presenceOpacity: 0.96,
    cameraPos: [0.0, 0.04, 8.08],
    cameraLookAt: [0.0, -0.2, -0.56],
    ribbonEnergy: 1.06,
    ribbonSpread: 0.96,
    ribbonStretch: 1.02,
    timelineMode: 0.0,
    contourOpacity: 0.64,
    regionalNodeOpacity: 0.84,
    networkScale: 1.14,
    networkOpacity: 0.92,
    infrastructureOpacity: 0.28,
    infrastructureFlow: 0.56,
    particleIntensity: 0.86,
    lightWarmth: 1.02
  }
];

export const DEFAULT_CHAPTER_ANCHORS: readonly BvaChapterAnchor[] = BVA_FLOW_KEYFRAMES.map(
  (kf) => ({
    id: kf.id,
    progress: kf.defaultProgress
  })
);

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Smooth cubic Hermite ease (C1 continuous, controlled peak velocity for cinematic gliding) */
function smootherstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function lerp3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/**
 * Computes responsive 3D scale multiplier across all requested device ranges:
 * - Small smartphones (320–374px): 0.44
 * - Standard smartphones (375–430px): 0.50
 * - Large smartphones (431–600px): 0.56
 * - Tablets (601–1024px): 0.78
 * - Desktop (> 1024px): 1.00
 */
export function resolveResponsiveWhistleScaleMultiplier(viewportWidth: number): number {
  const w = Math.max(viewportWidth || 1440, 320);
  if (w < 375) return 0.44;
  if (w <= 430) return 0.5;
  if (w <= 600) return 0.56;
  if (w <= 1024) return 0.78;
  return 1.0;
}

/**
 * Normalizes dynamically measured DOM section progress anchors so they always remain
 * strictly monotonic from 0 (hero) to 1 (closing), preventing jumps if a section is absent.
 */
export function normalizeChapterAnchors(
  anchors?: BvaChapterAnchor[]
): Array<{ keyframe: ChapterKeyframe; progress: number }> {
  const anchorMap = new Map<BvaFlowChapterId, number>();
  if (anchors) {
    for (const a of anchors) {
      if (Number.isFinite(a.progress)) {
        anchorMap.set(a.id, clamp(a.progress, 0, 1));
      }
    }
  }

  const resolved = BVA_FLOW_KEYFRAMES.map((kf) => ({
    keyframe: kf,
    progress: anchorMap.has(kf.id) ? anchorMap.get(kf.id)! : kf.defaultProgress
  }));

  resolved[0].progress = 0;
  resolved[resolved.length - 1].progress = 1;

  for (let i = 1; i < resolved.length - 1; i++) {
    const minAllowed = resolved[i - 1].progress + 0.04;
    const maxAllowed = 1 - (resolved.length - 1 - i) * 0.04;
    resolved[i].progress = clamp(resolved[i].progress, minAllowed, maxAllowed);
  }

  return resolved;
}

/**
 * Resolves rendering quality for desktop, tablet, mobile, software WebGL, and reduced-motion.
 * Preserves the full BVA identity storytelling layers across mobile and software GL while
 * keeping particle/node/segment budgets lightweight and smooth on smartphones.
 */
export function resolveBva3DProfile(input: Bva3DProfileInput): Bva3DPerformanceProfile {
  if (input.prefersReducedMotion || !input.webglAvailable) {
    return {
      tier: 'reduced',
      enabled: false,
      dpr: 1,
      antialias: false,
      useOpticalTransmission: false,
      isSoftwareGl: input.isSoftwareGl,
      ribbonCount: 0,
      ribbonSegments: 0,
      contourCount: 0,
      networkNodeCount: 0,
      particleCount: 0,
      orbitalRingCount: 0,
      wireframeDetail: 'low',
      frameIntervalMs: 100
    };
  }

  const isMobile = input.viewportWidth <= 600;
  const isTablet = input.viewportWidth > 600 && input.viewportWidth <= 1024;
  const safeDpr = Number.isFinite(input.devicePixelRatio) ? input.devicePixelRatio : 1;

  if (input.isSoftwareGl) {
    return {
      tier: 'software',
      enabled: true,
      dpr: 1,
      antialias: false,
      useOpticalTransmission: false,
      isSoftwareGl: true,
      ribbonCount: isMobile ? 3 : 4,
      ribbonSegments: isMobile ? 56 : 88,
      contourCount: isMobile ? 4 : 6,
      networkNodeCount: isMobile ? 14 : 24,
      particleCount: isMobile ? 55 : 110,
      orbitalRingCount: isMobile ? 2 : 3,
      wireframeDetail: isMobile ? 'low' : 'full',
      frameIntervalMs: 80
    };
  }

  if (isMobile) {
    return {
      tier: 'mobile',
      enabled: true,
      dpr: Math.min(safeDpr, 1.5),
      antialias: true,
      useOpticalTransmission: false,
      isSoftwareGl: false,
      ribbonCount: 3,
      ribbonSegments: 64,
      contourCount: 4,
      networkNodeCount: 16,
      particleCount: 60,
      orbitalRingCount: 2,
      wireframeDetail: 'low',
      frameIntervalMs: 16
    };
  }

  const lowCpu = typeof input.hardwareConcurrency === 'number' && input.hardwareConcurrency <= 4;
  if (isTablet || lowCpu) {
    return {
      tier: 'balanced',
      enabled: true,
      dpr: Math.min(safeDpr, 1.75),
      antialias: true,
      useOpticalTransmission: false,
      isSoftwareGl: false,
      ribbonCount: 4,
      ribbonSegments: 96,
      contourCount: 6,
      networkNodeCount: 24,
      particleCount: 120,
      orbitalRingCount: 3,
      wireframeDetail: 'full',
      frameIntervalMs: 16
    };
  }

  return {
    tier: 'high',
    enabled: true,
    dpr: Math.min(safeDpr, 2),
    antialias: true,
    useOpticalTransmission: false,
    isSoftwareGl: false,
    ribbonCount: 4,
    ribbonSegments: 112,
    contourCount: 7,
    networkNodeCount: 30,
    particleCount: 155,
    orbitalRingCount: 3,
    wireframeDetail: 'full',
    frameIntervalMs: 16
  };
}

/**
 * Pure, deterministic, fully reversible evaluation of the continuous 7-chapter
 * Plain Dark Golden-Yellow Whistle + BVA Political/Regional Identity choreography.
 */
export function evaluateWhistleFlowState(input: BvaWhistleFlowInput): BvaWhistleFlowState {
  const p = clamp(Number.isFinite(input.scrollProgress) ? input.scrollProgress : 0, 0, 1);
  const width = Math.max(input.viewportWidth || 1440, 320);
  const height = Math.max(input.viewportHeight || 900, 320);
  const aspect = width / height;

  const points = normalizeChapterAnchors(input.chapterAnchors);

  let idx = 0;
  for (let i = 0; i < points.length - 1; i++) {
    if (p >= points[i].progress && p <= points[i + 1].progress) {
      idx = i;
      break;
    }
    if (p > points[i + 1].progress) {
      idx = i;
    }
  }

  const start = points[idx];
  const end = points[Math.min(idx + 1, points.length - 1)];
  const span = Math.max(end.progress - start.progress, 1e-4);
  const rawT = clamp((p - start.progress) / span, 0, 1);
  const t = smootherstep(rawT);

  const activeChapter: BvaFlowChapterId = rawT < 0.5 ? start.keyframe.id : end.keyframe.id;

  const basePos = lerp3(start.keyframe.whistlePos, end.keyframe.whistlePos, t);
  const baseRot = lerp3(start.keyframe.whistleRot, end.keyframe.whistleRot, t);
  const baseScale = lerp(start.keyframe.whistleScale, end.keyframe.whistleScale, t);
  const presenceOpacity = lerp(start.keyframe.presenceOpacity, end.keyframe.presenceOpacity, t);

  const baseCamPos = lerp3(start.keyframe.cameraPos, end.keyframe.cameraPos, t);
  const baseCamLook = lerp3(start.keyframe.cameraLookAt, end.keyframe.cameraLookAt, t);

  const ribbonEnergy = lerp(start.keyframe.ribbonEnergy, end.keyframe.ribbonEnergy, t);
  const ribbonSpread = lerp(start.keyframe.ribbonSpread, end.keyframe.ribbonSpread, t);
  const ribbonStretch = lerp(start.keyframe.ribbonStretch, end.keyframe.ribbonStretch, t);
  const timelineMode = lerp(start.keyframe.timelineMode, end.keyframe.timelineMode, t);
  const contourOpacity = lerp(start.keyframe.contourOpacity, end.keyframe.contourOpacity, t);
  const regionalNodeOpacity = lerp(
    start.keyframe.regionalNodeOpacity,
    end.keyframe.regionalNodeOpacity,
    t
  );
  const networkScale = lerp(start.keyframe.networkScale, end.keyframe.networkScale, t);
  const networkOpacity = lerp(start.keyframe.networkOpacity, end.keyframe.networkOpacity, t);
  const infrastructureOpacity = lerp(
    start.keyframe.infrastructureOpacity,
    end.keyframe.infrastructureOpacity,
    t
  );
  const infrastructureFlow = lerp(
    start.keyframe.infrastructureFlow,
    end.keyframe.infrastructureFlow,
    t
  );
  const particleIntensity = lerp(start.keyframe.particleIntensity, end.keyframe.particleIntensity, t);
  const lightWarmth = lerp(start.keyframe.lightWarmth, end.keyframe.lightWarmth, t);

  // Viewport-responsive scale & calmer mobile choreography
  const isMobile = width <= 600;
  const isTablet = width > 600 && width <= 1024;
  const responsiveScaleMul = resolveResponsiveWhistleScaleMultiplier(width);
  const responsiveXSpread = isMobile ? 0.34 : isTablet ? 0.68 : clamp(aspect / 1.6, 0.82, 1.15);
  const mobileRotDamp = isMobile ? 0.58 : isTablet ? 0.82 : 1.0;

  // Continuous Gaussian sweep accent during Development chapter
  const devAnchorProgress = points.find((pt) => pt.keyframe.id === 'development')?.progress ?? 0.68;
  const devDist = (p - devAnchorProgress) / 0.08;
  const devSweepBoost = Math.exp(-0.5 * devDist * devDist) * (isMobile ? 0.1 : 0.32);

  // Subtle ambient hover & breathing drift when stationary (zero unwanted spinning)
  const time = input.reducedMotion ? 0 : input.elapsedTime ?? 0;
  const idleMul = isMobile ? 0.55 : 1.0;
  const idleY = Math.sin(time * 0.74) * 0.075 * idleMul;
  const idleRotY = Math.sin(time * 0.48) * 0.048 * idleMul;
  const idleRotX = Math.cos(time * 0.58) * 0.024 * idleMul;
  const idleRotZ = Math.sin(time * 0.42 + 0.8) * 0.018 * idleMul;

  // Restrained desktop-only mouse parallax
  const ptrX = isMobile || isTablet || input.reducedMotion ? 0 : clamp(input.pointerX ?? 0, -1, 1);
  const ptrY = isMobile || isTablet || input.reducedMotion ? 0 : clamp(input.pointerY ?? 0, -1, 1);

  const whistlePosition: [number, number, number] = [
    basePos[0] * responsiveXSpread + devSweepBoost + ptrX * 0.22,
    basePos[1] + (isMobile ? 0.56 : 0) + idleY - ptrY * 0.12,
    basePos[2] - (isMobile ? 0.92 : 0)
  ];

  const whistleRotation: [number, number, number] = [
    baseRot[0] * mobileRotDamp + idleRotX + ptrY * 0.06,
    baseRot[1] * mobileRotDamp + idleRotY + ptrX * 0.09,
    baseRot[2] * mobileRotDamp + idleRotZ
  ];

  const whistleScale = baseScale * responsiveScaleMul;

  const cameraPosition: [number, number, number] = [
    baseCamPos[0] * (isMobile ? 0.4 : 1.0) + ptrX * 0.16,
    baseCamPos[1] * (isMobile ? 0.5 : 1.0) - ptrY * 0.09,
    baseCamPos[2] + (isMobile ? 1.55 : isTablet ? 0.55 : 0)
  ];

  const cameraLookAt: [number, number, number] = [
    baseCamLook[0] * responsiveXSpread,
    baseCamLook[1],
    baseCamLook[2]
  ];

  // Approximate viewport width ratio (whistle model span ~3.32 units, FOV 38 deg)
  const distToWhistle = Math.max(cameraPosition[2] - whistlePosition[2], 2.5);
  const visibleHeight = 2 * distToWhistle * Math.tan((38 * Math.PI) / 360);
  const visibleWidth = visibleHeight * Math.max(aspect, 0.42);
  const estimatedViewportWidthRatio = clamp((3.32 * whistleScale) / visibleWidth, 0.1, 0.85);

  return {
    activeChapter,
    scrollProgress: p,
    whistlePosition,
    whistleRotation,
    whistleScale,
    presenceOpacity: isMobile ? presenceOpacity * 0.78 : presenceOpacity,
    cameraPosition,
    cameraLookAt,
    ribbonEnergy,
    ribbonSpread,
    ribbonStretch,
    timelineMode,
    contourOpacity,
    regionalNodeOpacity,
    networkScale,
    networkOpacity,
    infrastructureOpacity,
    infrastructureFlow,
    orbitalScale: networkScale,
    orbitalOpacity: networkOpacity,
    particleIntensity: isMobile ? particleIntensity * 0.7 : particleIntensity,
    lightWarmth,
    estimatedViewportWidthRatio
  };
}
