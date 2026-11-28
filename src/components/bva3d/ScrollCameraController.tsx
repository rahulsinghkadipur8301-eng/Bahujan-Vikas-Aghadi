import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  BvaChapterAnchor,
  BvaFlowChapterId,
  BvaWhistleFlowState,
  DEFAULT_CHAPTER_ANCHORS,
  evaluateWhistleFlowState
} from '../../utils/bvaWhistleFlowMath';
import {
  evaluateMarathiTypographyState,
  MarathiPhrasePose,
  MarathiPhraseUnitId
} from '../../utils/marathiTypographyMath';
import { BvaWhistleMaterialSet } from './WhistleMaterial';
import { MarathiTypographyRefs } from './Marathi3DTypography';

gsap.registerPlugin(ScrollTrigger);

interface ScrollCameraControllerProps {
  routeKey: string;
  isSoftwareGl: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  whistleGroupRef: React.RefObject<THREE.Group | null>;
  whistleMaterialsRef: React.MutableRefObject<BvaWhistleMaterialSet | null>;
  bridgeShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
  marathiRefs: React.MutableRefObject<MarathiTypographyRefs>;
  ribbonGroupRef: React.RefObject<THREE.Group | null>;
  contourGroupRef: React.RefObject<THREE.Group | null>;
  ribbonShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
  contourShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
  regionalCorridorShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
  regionalMarkerMatsRef: React.MutableRefObject<THREE.MeshBasicMaterial[]>;
  networkGroupRef: React.RefObject<THREE.Group | null>;
  auraMaterialRef: React.MutableRefObject<THREE.ShaderMaterial | null>;
  ringMaterialsRef: React.MutableRefObject<THREE.MeshBasicMaterial[]>;
  infraGroupRef: React.RefObject<THREE.Group | null>;
  wireframeLineMatsRef: React.MutableRefObject<THREE.LineBasicMaterial[]>;
  transitShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
  glassBackdropMatRef: React.MutableRefObject<THREE.ShaderMaterial | null>;
  particlesGroupRef: React.RefObject<THREE.Group | null>;
  pointsMaterialRef: React.MutableRefObject<THREE.ShaderMaterial | null>;
  keyLightRef: React.RefObject<THREE.DirectionalLight | null>;
  rimLightRef: React.RefObject<THREE.DirectionalLight | null>;
  flowRef: React.MutableRefObject<BvaWhistleFlowState>;
}

const SECTION_DOM_MAP: Array<{ id: BvaFlowChapterId; selector: string }> = [
  { id: 'hero', selector: '#home-hero' },
  { id: 'about', selector: '#home-about' },
  { id: 'leadership', selector: '#home-leadership' },
  { id: 'history', selector: '#home-history' },
  { id: 'development', selector: '#home-development' },
  { id: 'explore', selector: '#home-explore' },
  { id: 'closing', selector: 'footer' }
];

const MARATHI_UNIT_IDS: readonly MarathiPhraseUnitId[] = [
  'appa',
  'dada',
  'bhoomiputra',
  'vasaiVirarBhoomiputra',
  'combinedFinale'
];

function computeDocumentScrollProgress(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  return THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
}

function measureSectionAnchors(): BvaChapterAnchor[] {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return [...DEFAULT_CHAPTER_ANCHORS];
  }
  const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);

  let foundCount = 0;
  const anchors: BvaChapterAnchor[] = SECTION_DOM_MAP.map((entry) => {
    const el = document.querySelector<HTMLElement>(entry.selector);
    if (!el) {
      const def = DEFAULT_CHAPTER_ANCHORS.find((a) => a.id === entry.id);
      return { id: entry.id, progress: def ? def.progress : 0 };
    }
    foundCount += 1;
    const rect = el.getBoundingClientRect();
    const docTop = rect.top + window.scrollY;
    const targetScroll =
      entry.id === 'hero'
        ? 0
        : entry.id === 'closing'
        ? maxScroll
        : Math.max(0, docTop - window.innerHeight * 0.22);
    return {
      id: entry.id,
      progress: THREE.MathUtils.clamp(targetScroll / maxScroll, 0, 1)
    };
  });

  if (foundCount < 4) {
    return [...DEFAULT_CHAPTER_ANCHORS];
  }
  return anchors;
}

/**
 * Single coordinated GSAP ScrollTrigger + Three.js camera/scene choreography controller:
 * - Synchronizes the golden-yellow whistle with curved deep navy-blue body lines,
 *   cinematic 3D Marathi Devanagari typography ("आपले अप्पा", "आपले दादा", "भूमिपुत्र",
 *   "वसई-विरारचे भूमिपुत्र", combined finale), regional contours, community network,
 *   infrastructure wireframes, particles, and studio lighting.
 * - Zero React re-renders during scroll; strictly reversible on scroll up/down.
 */
export const ScrollCameraController: React.FC<ScrollCameraControllerProps> = ({
  routeKey,
  isSoftwareGl,
  containerRef,
  whistleGroupRef,
  whistleMaterialsRef,
  bridgeShadersRef,
  marathiRefs,
  ribbonGroupRef,
  contourGroupRef,
  ribbonShadersRef,
  contourShadersRef,
  regionalCorridorShadersRef,
  regionalMarkerMatsRef,
  networkGroupRef,
  auraMaterialRef,
  ringMaterialsRef,
  infraGroupRef,
  wireframeLineMatsRef,
  transitShadersRef,
  glassBackdropMatRef,
  particlesGroupRef,
  pointsMaterialRef,
  keyLightRef,
  rimLightRef,
  flowRef
}) => {
  const { camera, invalidate } = useThree();

  const targetScrollRef = useRef<number>(computeDocumentScrollProgress());
  const smoothScrollRef = useRef<number>(targetScrollRef.current);
  const anchorsRef = useRef<BvaChapterAnchor[]>([...DEFAULT_CHAPTER_ANCHORS]);
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerSmoothRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const elapsedRef = useRef<number>(0);

  const camTargetVec = useRef(new THREE.Vector3());
  const lookAtCurrentVec = useRef(new THREE.Vector3(0.2, 0.05, -0.35));
  const lookAtTargetVec = useRef(new THREE.Vector3());
  const lastTelemetryKeyRef = useRef<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const refreshAnchors = () => {
      anchorsRef.current = measureSectionAnchors();
      targetScrollRef.current = computeDocumentScrollProgress();
      invalidate();
    };

    refreshAnchors();
    const timerA = window.setTimeout(refreshAnchors, 220);
    const timerB = window.setTimeout(refreshAnchors, 900);

    const st = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.35,
      onUpdate: (self) => {
        targetScrollRef.current = THREE.MathUtils.clamp(self.progress, 0, 1);
        invalidate();
      }
    });

    const onScroll = () => {
      targetScrollRef.current = computeDocumentScrollProgress();
      invalidate();
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (window.innerWidth <= 1024) return;
      const nx = (ev.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (ev.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      pointerTargetRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTargetRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
      if (!isSoftwareGl) invalidate();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', refreshAnchors, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let swTimer: number | null = null;
    if (isSoftwareGl) {
      swTimer = window.setInterval(() => {
        if (!document.hidden) {
          invalidate();
        }
      }, 140);
    }

    return () => {
      window.clearTimeout(timerA);
      window.clearTimeout(timerB);
      if (swTimer !== null) window.clearInterval(swTimer);
      st.kill();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', refreshAnchors);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [routeKey, isSoftwareGl, invalidate]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.08);
    elapsedRef.current += dt;

    const scrollDamp = isSoftwareGl ? 18.0 : 7.5;
    const poseDamp = isSoftwareGl ? 18.0 : 6.8;

    smoothScrollRef.current = THREE.MathUtils.damp(
      smoothScrollRef.current,
      targetScrollRef.current,
      scrollDamp,
      dt
    );

    pointerSmoothRef.current.x = THREE.MathUtils.damp(
      pointerSmoothRef.current.x,
      pointerTargetRef.current.x,
      4.5,
      dt
    );
    pointerSmoothRef.current.y = THREE.MathUtils.damp(
      pointerSmoothRef.current.y,
      pointerTargetRef.current.y,
      4.5,
      dt
    );

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const isMobile = vw <= 600;

    const state = evaluateWhistleFlowState({
      scrollProgress: smoothScrollRef.current,
      viewportWidth: vw,
      viewportHeight: vh,
      chapterAnchors: anchorsRef.current,
      pointerX: pointerSmoothRef.current.x,
      pointerY: pointerSmoothRef.current.y,
      elapsedTime: elapsedRef.current,
      reducedMotion: false
    });
    flowRef.current = state;

    const marathiState = evaluateMarathiTypographyState({
      scrollProgress: smoothScrollRef.current,
      viewportWidth: vw,
      viewportHeight: vh,
      chapterAnchors: anchorsRef.current,
      pointerX: pointerSmoothRef.current.x,
      pointerY: pointerSmoothRef.current.y,
      elapsedTime: elapsedRef.current,
      reducedMotion: false
    });

    // A. Golden-Yellow Whistle (#C49A16) with Curved Navy-Blue (#10285D) Body Detailing
    const whistle = whistleGroupRef.current;
    if (whistle) {
      whistle.position.x = THREE.MathUtils.damp(
        whistle.position.x,
        state.whistlePosition[0],
        poseDamp,
        dt
      );
      whistle.position.y = THREE.MathUtils.damp(
        whistle.position.y,
        state.whistlePosition[1],
        poseDamp,
        dt
      );
      whistle.position.z = THREE.MathUtils.damp(
        whistle.position.z,
        state.whistlePosition[2],
        poseDamp,
        dt
      );

      whistle.rotation.x = THREE.MathUtils.damp(
        whistle.rotation.x,
        state.whistleRotation[0],
        poseDamp,
        dt
      );
      whistle.rotation.y = THREE.MathUtils.damp(
        whistle.rotation.y,
        state.whistleRotation[1],
        poseDamp,
        dt
      );
      whistle.rotation.z = THREE.MathUtils.damp(
        whistle.rotation.z,
        state.whistleRotation[2],
        poseDamp,
        dt
      );

      const nextScale = THREE.MathUtils.damp(whistle.scale.x, state.whistleScale, poseDamp, dt);
      whistle.scale.setScalar(nextScale);
    }

    const mats = whistleMaterialsRef.current;
    if (mats) {
      mats.applyPresence(state.presenceOpacity);
    }

    const bridgeShaders = bridgeShadersRef.current;
    for (let i = 0; i < bridgeShaders.length; i++) {
      const mat = bridgeShaders[i];
      mat.uniforms.uTime.value = elapsedRef.current;
      mat.uniforms.uEnergy.value = state.ribbonEnergy;
      mat.uniforms.uOpacity.value =
        (0.24 + state.presenceOpacity * 0.42) * (isMobile ? 0.62 : 1.0);
    }

    // A2. Cinematic 3D Marathi Devanagari Typography ("आपले अप्पा", "आपले दादा", "भूमिपुत्र", "वसई-विरारचे भूमिपुत्र")
    for (let i = 0; i < MARATHI_UNIT_IDS.length; i++) {
      const id = MARATHI_UNIT_IDS[i];
      const pose: MarathiPhrasePose = marathiState[id];
      const handle = marathiRefs.current[id];
      if (!handle || !handle.group) continue;

      const wasVisible = handle.group.visible;
      handle.group.visible = pose.visible;

      if (!pose.visible) {
        if (handle.frontShader) handle.frontShader.uniforms.uOpacity.value = 0;
        if (handle.haloShader) handle.haloShader.uniforms.uOpacity.value = 0;
        for (let k = 0; k < handle.extrusionMats.length; k++) {
          handle.extrusionMats[k].opacity = 0;
        }
        continue;
      }

      if (!wasVisible) {
        // Snap cleanly into spawn position when entering visibility window so phrases never fly across screen
        handle.group.position.set(pose.position[0], pose.position[1], pose.position[2]);
        handle.group.rotation.set(pose.rotation[0], pose.rotation[1], pose.rotation[2]);
        handle.group.scale.setScalar(pose.scale);
      } else {
        handle.group.position.x = THREE.MathUtils.damp(handle.group.position.x, pose.position[0], poseDamp, dt);
        handle.group.position.y = THREE.MathUtils.damp(handle.group.position.y, pose.position[1], poseDamp, dt);
        handle.group.position.z = THREE.MathUtils.damp(handle.group.position.z, pose.position[2], poseDamp, dt);

        handle.group.rotation.x = THREE.MathUtils.damp(handle.group.rotation.x, pose.rotation[0], poseDamp, dt);
        handle.group.rotation.y = THREE.MathUtils.damp(handle.group.rotation.y, pose.rotation[1], poseDamp, dt);
        handle.group.rotation.z = THREE.MathUtils.damp(handle.group.rotation.z, pose.rotation[2], poseDamp, dt);

        const nextS = THREE.MathUtils.damp(handle.group.scale.x, pose.scale, poseDamp, dt);
        handle.group.scale.setScalar(nextS);
      }

      if (handle.frontShader) {
        handle.frontShader.uniforms.uOpacity.value = pose.opacity;
        handle.frontShader.uniforms.uShimmer.value = pose.shimmerPhase;
      }
      if (handle.haloShader) {
        handle.haloShader.uniforms.uOpacity.value = pose.haloOpacity;
        handle.haloShader.uniforms.uTime.value = elapsedRef.current;
      }
      const sliceCount = Math.max(handle.extrusionMats.length, 1);
      for (let k = 0; k < handle.extrusionMats.length; k++) {
        const depthFade = 1.0 - (k / sliceCount) * 0.42;
        handle.extrusionMats[k].opacity = pose.opacity * 0.76 * depthFade;
      }
    }

    // B. Golden-Yellow Glass Ribbons & Deep Navy-Blue Motion Lines (morphing to Timeline in History)
    const ribbonGroup = ribbonGroupRef.current;
    if (ribbonGroup) {
      ribbonGroup.position.x = THREE.MathUtils.damp(
        ribbonGroup.position.x,
        state.whistlePosition[0] * 0.32,
        5.0,
        dt
      );
      ribbonGroup.position.y = THREE.MathUtils.damp(
        ribbonGroup.position.y,
        state.whistlePosition[1] * 0.42,
        5.0,
        dt
      );
      ribbonGroup.position.z = THREE.MathUtils.damp(
        ribbonGroup.position.z,
        state.whistlePosition[2] - 0.55,
        5.0,
        dt
      );
      ribbonGroup.scale.x = THREE.MathUtils.damp(ribbonGroup.scale.x, state.ribbonStretch, 4.5, dt);
      ribbonGroup.scale.y = THREE.MathUtils.damp(ribbonGroup.scale.y, state.ribbonSpread, 4.5, dt);
      const targetRotZ =
        Math.sin(state.scrollProgress * Math.PI * 2) *
        (isMobile ? 0.06 : 0.11) *
        (1 - state.timelineMode * 0.85);
      ribbonGroup.rotation.z = THREE.MathUtils.damp(ribbonGroup.rotation.z, targetRotZ, 4.5, dt);
    }

    const ribbonShaders = ribbonShadersRef.current;
    const heroRibbonCalm = THREE.MathUtils.lerp(0.68, 1.0, THREE.MathUtils.clamp(state.scrollProgress * 6.0, 0, 1));
    for (let i = 0; i < ribbonShaders.length; i++) {
      const mat = ribbonShaders[i];
      mat.uniforms.uTime.value = elapsedRef.current;
      mat.uniforms.uScroll.value = state.scrollProgress;
      mat.uniforms.uEnergy.value = state.ribbonEnergy;
      mat.uniforms.uTimelineMode.value = state.timelineMode;
      mat.uniforms.uOpacity.value =
        (0.28 + state.presenceOpacity * 0.42) * heroRibbonCalm * (isMobile ? 0.68 : 1.0);
    }

    // C. Vasai–Virar, Nalasopara & Palghar Regional Identity Layer (Contours + Verified Corridors & Nodes)
    const contourGroup = contourGroupRef.current;
    if (contourGroup) {
      const regScale = isMobile ? 0.64 : vw <= 1024 ? 0.84 : 1.0;
      contourGroup.scale.setScalar(THREE.MathUtils.damp(contourGroup.scale.x, regScale, 4.8, dt));
      contourGroup.position.y = THREE.MathUtils.damp(
        contourGroup.position.y,
        (state.scrollProgress - 0.5) * -0.52,
        4.2,
        dt
      );
    }
    const contourShaders = contourShadersRef.current;
    for (let i = 0; i < contourShaders.length; i++) {
      const mat = contourShaders[i];
      mat.uniforms.uTime.value = elapsedRef.current;
      mat.uniforms.uScroll.value = state.scrollProgress;
      mat.uniforms.uOpacity.value = state.contourOpacity * (isMobile ? 0.65 : 1.0);
    }
    const corridorShaders = regionalCorridorShadersRef.current;
    for (let i = 0; i < corridorShaders.length; i++) {
      const mat = corridorShaders[i];
      mat.uniforms.uTime.value = elapsedRef.current;
      mat.uniforms.uOpacity.value = state.regionalNodeOpacity * (isMobile ? 0.62 : 0.92);
    }
    const markerMats = regionalMarkerMatsRef.current;
    for (let i = 0; i < markerMats.length; i++) {
      const base = i === 0 ? 0.44 : 0.56;
      markerMats[i].opacity = base * state.regionalNodeOpacity * (isMobile ? 0.68 : 1.0);
    }

    // D. Atmospheric Aura & Subtle Orbital Rings Framing the Whistle
    const network = networkGroupRef.current;
    if (network && whistle) {
      network.position.set(
        whistle.position.x * 0.92,
        whistle.position.y * 0.92,
        whistle.position.z - 0.18
      );
      const targetNetScale = state.networkScale * (isMobile ? 0.56 : vw <= 1024 ? 0.8 : 1.0);
      const nextNetScale = THREE.MathUtils.damp(network.scale.x, targetNetScale, 5.2, dt);
      network.scale.setScalar(nextNetScale);
      network.rotation.z = elapsedRef.current * 0.08 + state.scrollProgress * 0.9;
      network.rotation.y = Math.sin(elapsedRef.current * 0.22 + state.scrollProgress * Math.PI * 0.65) * (isMobile ? 0.04 : 0.09);
    }

    if (auraMaterialRef.current) {
      auraMaterialRef.current.uniforms.uTime.value = elapsedRef.current;
      auraMaterialRef.current.uniforms.uWarmth.value = state.lightWarmth;
      auraMaterialRef.current.uniforms.uOpacity.value =
        (0.28 + state.presenceOpacity * 0.42) * state.lightWarmth * (isMobile ? 0.72 : 1.0);
    }

    const ringMats = ringMaterialsRef.current;
    for (let i = 0; i < ringMats.length; i++) {
      const base = i === 0 ? 0.28 : i === 1 ? 0.22 : 0.16;
      ringMats[i].opacity = base * state.networkOpacity * (isMobile ? 0.65 : 1.0);
    }

    // E. Architectural 3D Infrastructure Wireframes, Transit Lines & Subtle 3D Glass Layers
    const infra = infraGroupRef.current;
    if (infra) {
      const infraScale = isMobile ? 0.62 : vw <= 1024 ? 0.84 : 1.0;
      infra.scale.setScalar(THREE.MathUtils.damp(infra.scale.x, infraScale, 5.0, dt));
      infra.position.y = THREE.MathUtils.damp(
        infra.position.y,
        (0.5 - state.infrastructureOpacity) * -0.45,
        4.5,
        dt
      );
      infra.rotation.y = Math.sin(elapsedRef.current * 0.14 + state.scrollProgress * 2.0) * 0.05;
    }
    const wireMats = wireframeLineMatsRef.current;
    for (let i = 0; i < wireMats.length; i++) {
      const base = i === 0 ? 0.42 : 0.46;
      wireMats[i].opacity = base * state.infrastructureOpacity * (isMobile ? 0.74 : 1.0);
    }
    const transitShaders = transitShadersRef.current;
    for (let i = 0; i < transitShaders.length; i++) {
      const mat = transitShaders[i];
      mat.uniforms.uTime.value = elapsedRef.current;
      mat.uniforms.uFlow.value = state.infrastructureFlow;
      mat.uniforms.uOpacity.value = state.infrastructureOpacity * (isMobile ? 0.7 : 1.0);
    }
    if (glassBackdropMatRef.current) {
      glassBackdropMatRef.current.uniforms.uTime.value = elapsedRef.current;
      glassBackdropMatRef.current.uniforms.uOpacity.value =
        state.infrastructureOpacity * (isMobile ? 0.55 : 0.95);
    }

    // F. Restrained Golden-Yellow & Deep Navy-Blue Atmospheric Particles
    if (pointsMaterialRef.current) {
      pointsMaterialRef.current.uniforms.uTime.value = elapsedRef.current;
      pointsMaterialRef.current.uniforms.uScroll.value = state.scrollProgress;
      pointsMaterialRef.current.uniforms.uIntensity.value = state.particleIntensity;
    }
    if (particlesGroupRef.current) {
      particlesGroupRef.current.rotation.y =
        Math.sin(elapsedRef.current * 0.09 + state.scrollProgress * 1.8) * 0.07;
    }

    // G. Studio Lighting Warmth Modulation (exact parity with Whistle3DCanvas 2.05 key / 1.35 rim)
    if (keyLightRef.current) {
      keyLightRef.current.intensity = 1.96 + state.lightWarmth * 0.14;
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = 1.26 + state.lightWarmth * 0.14;
    }

    // H. Smooth Camera Motion & LookAt Framing
    camTargetVec.current.set(
      state.cameraPosition[0],
      state.cameraPosition[1],
      state.cameraPosition[2]
    );
    camera.position.x = THREE.MathUtils.damp(camera.position.x, camTargetVec.current.x, 5.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, camTargetVec.current.y, 5.5, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camTargetVec.current.z, 5.5, dt);

    lookAtTargetVec.current.set(
      state.cameraLookAt[0],
      state.cameraLookAt[1],
      state.cameraLookAt[2]
    );
    lookAtCurrentVec.current.x = THREE.MathUtils.damp(
      lookAtCurrentVec.current.x,
      lookAtTargetVec.current.x,
      5.5,
      dt
    );
    lookAtCurrentVec.current.y = THREE.MathUtils.damp(
      lookAtCurrentVec.current.y,
      lookAtTargetVec.current.y,
      5.5,
      dt
    );
    lookAtCurrentVec.current.z = THREE.MathUtils.damp(
      lookAtCurrentVec.current.z,
      lookAtTargetVec.current.z,
      5.5,
      dt
    );
    camera.lookAt(lookAtCurrentVec.current);

    // I. Direct DOM telemetry attributes (zero React re-renders during scroll)
    const host = containerRef.current;
    if (host) {
      const roundedProgress = Math.round(state.scrollProgress * 100);
      const roundedScale = state.whistleScale.toFixed(2);
      const telemetryKey = `${state.activeChapter}|${marathiState.activePhraseKey}|${roundedProgress}|${roundedScale}`;
      if (lastTelemetryKeyRef.current !== telemetryKey) {
        lastTelemetryKeyRef.current = telemetryKey;
        host.setAttribute('data-active-chapter', state.activeChapter);
        host.setAttribute('data-marathi-phrase', marathiState.activePhraseKey);
        host.setAttribute('data-marathi-mobile', marathiState.isMobileComposition ? 'true' : 'false');
        host.setAttribute('data-scroll-progress', (roundedProgress / 100).toFixed(2));
        host.setAttribute('data-whistle-scale', roundedScale);
        host.setAttribute('data-whistle-source', 'single-source-bvaWhistleGeometry');
        host.setAttribute('data-presence-opacity', state.presenceOpacity.toFixed(2));
        host.setAttribute('data-timeline-mode', state.timelineMode.toFixed(2));
        host.setAttribute('data-infra-opacity', state.infrastructureOpacity.toFixed(2));
        host.setAttribute('data-contour-opacity', state.contourOpacity.toFixed(2));
        host.setAttribute('data-regional-opacity', state.regionalNodeOpacity.toFixed(2));
      }
    }
  });

  return null;
};
