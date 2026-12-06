import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import {
  Bva3DPerformanceProfile,
  BvaWhistleFlowState,
  evaluateWhistleFlowState,
  resolveBva3DProfile
} from '../../utils/bvaWhistleFlowMath';
import { BvaWhistleMaterialSet } from './WhistleMaterial';
import { WhistleModel } from './WhistleModel';
import {
  Marathi3DTypography,
  MarathiTypographyRefs
} from './Marathi3DTypography';
import { GoldenBlueFlowRibbons } from './GoldenBlueFlowRibbons';
import { RegionalIdentityGraphics } from './RegionalIdentityGraphics';
import { CommunityNetwork } from './CommunityNetwork';
import { InfrastructureWireframes } from './InfrastructureWireframes';
import { GoldenBlueParticles } from './GoldenBlueParticles';
import { SceneLighting } from './SceneLighting';
import { ScrollCameraController } from './ScrollCameraController';
import { PerformanceFallback } from './PerformanceFallback';

interface BVA3DBackgroundProps {
  routeKey: string;
}

interface WebGLProbeResult {
  webglAvailable: boolean;
  isSoftwareGl: boolean;
}

function probeWebGLCapabilities(): WebGLProbeResult {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { webglAvailable: false, isSoftwareGl: false };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2', { powerPreference: 'high-performance' }) as
        | WebGL2RenderingContext
        | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { webglAvailable: false, isSoftwareGl: false };
    }
    let rendererStr = '';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    } else {
      rendererStr = String(gl.getParameter(gl.RENDERER) || '');
    }
    const isSoftwareGl = /swiftshader|llvmpipe|softpipe|mesa offscreen|basic render/i.test(
      rendererStr
    );
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { webglAvailable: true, isSoftwareGl };
  } catch {
    return { webglAvailable: false, isSoftwareGl: false };
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class Bva3DErrorBoundary extends Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function createEmptyMarathiRefs(): MarathiTypographyRefs {
  return {
    appa: { group: null, frontShader: null, extrusionMats: [], haloShader: null },
    dada: { group: null, frontShader: null, extrusionMats: [], haloShader: null },
    bhoomiputra: { group: null, frontShader: null, extrusionMats: [], haloShader: null },
    vasaiVirarBhoomiputra: { group: null, frontShader: null, extrusionMats: [], haloShader: null },
    combinedFinale: { group: null, frontShader: null, extrusionMats: [], haloShader: null }
  };
}

interface Bva3DSceneContentProps {
  routeKey: string;
  profile: Bva3DPerformanceProfile;
  isMobileViewport: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

const Bva3DSceneContent: React.FC<Bva3DSceneContentProps> = ({
  routeKey,
  profile,
  isMobileViewport,
  containerRef
}) => {
  const whistleGroupRef = useRef<THREE.Group | null>(null);
  const whistleMaterialsRef = useRef<BvaWhistleMaterialSet | null>(null);
  const bridgeShadersRef = useRef<THREE.ShaderMaterial[]>([]);
  const marathiRefs = useRef<MarathiTypographyRefs>(createEmptyMarathiRefs());
  const ribbonGroupRef = useRef<THREE.Group | null>(null);
  const contourGroupRef = useRef<THREE.Group | null>(null);
  const ribbonShadersRef = useRef<THREE.ShaderMaterial[]>([]);
  const contourShadersRef = useRef<THREE.ShaderMaterial[]>([]);
  const regionalCorridorShadersRef = useRef<THREE.ShaderMaterial[]>([]);
  const regionalMarkerMatsRef = useRef<THREE.MeshBasicMaterial[]>([]);
  const networkGroupRef = useRef<THREE.Group | null>(null);
  const auraMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const ringMaterialsRef = useRef<THREE.MeshBasicMaterial[]>([]);
  const infraGroupRef = useRef<THREE.Group | null>(null);
  const wireframeLineMatsRef = useRef<THREE.LineBasicMaterial[]>([]);
  const transitShadersRef = useRef<THREE.ShaderMaterial[]>([]);
  const glassBackdropMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const particlesGroupRef = useRef<THREE.Group | null>(null);
  const pointsMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);

  const flowRef = useRef<BvaWhistleFlowState>(
    evaluateWhistleFlowState({
      scrollProgress: 0,
      viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1440,
      viewportHeight: typeof window !== 'undefined' ? window.innerHeight : 900,
      elapsedTime: 0
    })
  );

  return (
    <>
      <SceneLighting keyLightRef={keyLightRef} rimLightRef={rimLightRef} />
      <WhistleModel
        whistleGroupRef={whistleGroupRef}
        materialsRef={whistleMaterialsRef}
        bridgeShadersRef={bridgeShadersRef}
      />
      <Marathi3DTypography
        isMobile={isMobileViewport}
        isSoftwareGl={profile.isSoftwareGl}
        refs={marathiRefs}
      />
      <GoldenBlueFlowRibbons
        ribbonCount={profile.ribbonCount}
        ribbonSegments={profile.ribbonSegments}
        ribbonGroupRef={ribbonGroupRef}
        ribbonShadersRef={ribbonShadersRef}
      />
      <RegionalIdentityGraphics
        contourCount={profile.contourCount}
        contourGroupRef={contourGroupRef}
        contourShadersRef={contourShadersRef}
        regionalCorridorShadersRef={regionalCorridorShadersRef}
        regionalMarkerMatsRef={regionalMarkerMatsRef}
      />
      <CommunityNetwork
        orbitalRingCount={profile.orbitalRingCount}
        networkGroupRef={networkGroupRef}
        auraMaterialRef={auraMaterialRef}
        ringMaterialsRef={ringMaterialsRef}
      />
      <InfrastructureWireframes
        detail={profile.wireframeDetail}
        infraGroupRef={infraGroupRef}
        wireframeLineMatsRef={wireframeLineMatsRef}
        transitShadersRef={transitShadersRef}
        glassBackdropMatRef={glassBackdropMatRef}
      />
      <GoldenBlueParticles
        particleCount={profile.particleCount}
        particlesGroupRef={particlesGroupRef}
        pointsMaterialRef={pointsMaterialRef}
      />
      <ScrollCameraController
        routeKey={routeKey}
        isSoftwareGl={profile.isSoftwareGl}
        containerRef={containerRef}
        whistleGroupRef={whistleGroupRef}
        whistleMaterialsRef={whistleMaterialsRef}
        bridgeShadersRef={bridgeShadersRef}
        marathiRefs={marathiRefs}
        ribbonGroupRef={ribbonGroupRef}
        contourGroupRef={contourGroupRef}
        ribbonShadersRef={ribbonShadersRef}
        contourShadersRef={contourShadersRef}
        regionalCorridorShadersRef={regionalCorridorShadersRef}
        regionalMarkerMatsRef={regionalMarkerMatsRef}
        networkGroupRef={networkGroupRef}
        auraMaterialRef={auraMaterialRef}
        ringMaterialsRef={ringMaterialsRef}
        infraGroupRef={infraGroupRef}
        wireframeLineMatsRef={wireframeLineMatsRef}
        transitShadersRef={transitShadersRef}
        glassBackdropMatRef={glassBackdropMatRef}
        particlesGroupRef={particlesGroupRef}
        pointsMaterialRef={pointsMaterialRef}
        keyLightRef={keyLightRef}
        rimLightRef={rimLightRef}
        flowRef={flowRef}
      />
    </>
  );
};

/**
 * ONE Persistent Background-Only Full-Viewport 3D Experience (`z-[1]` behind all content):
 * - Single-source-of-truth BVA 3D Whistle (`buildBvaWhistleModel()`): 100% identical to the
 *   reference whistle in "ELECTORAL MANDATE & PARTY SYMBOL · 3D WHISTLE" (#D4A000 + #0A1B42)
 * - Clean golden-navy atmospheric aura and subtle orbital rings framing the whistle
 * - Crisp 3D Marathi Devanagari Typography in Leadership, Explore, and Footer chapters
 * - Regional contours, infrastructure wireframes, and subtle atmospheric particles
 */
export const BVA3DBackground: React.FC<BVA3DBackgroundProps> = ({ routeKey }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState<boolean>(
    () => (typeof document !== 'undefined' ? document.hidden : false)
  );
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(
    () => (typeof window !== 'undefined' ? window.innerWidth <= 600 : false)
  );

  const probe = useMemo(() => probeWebGLCapabilities(), []);

  const [profile, setProfile] = useState<Bva3DPerformanceProfile>(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    return resolveBva3DProfile({
      viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1440,
      devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      hardwareConcurrency:
        typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined,
      prefersReducedMotion: prefersReduced,
      webglAvailable: probe.webglAvailable,
      isSoftwareGl: probe.isSoftwareGl
    });
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateProfile = () => {
      setIsMobileViewport(window.innerWidth <= 600);
      setProfile(
        resolveBva3DProfile({
          viewportWidth: window.innerWidth,
          devicePixelRatio: window.devicePixelRatio || 1,
          hardwareConcurrency: navigator.hardwareConcurrency,
          prefersReducedMotion: mql.matches,
          webglAvailable: probe.webglAvailable,
          isSoftwareGl: probe.isSoftwareGl
        })
      );
    };

    const handleVisibility = () => {
      setIsTabHidden(document.hidden);
    };

    window.addEventListener('resize', updateProfile, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    mql.addEventListener?.('change', updateProfile);
    return () => {
      window.removeEventListener('resize', updateProfile);
      document.removeEventListener('visibilitychange', handleVisibility);
      mql.removeEventListener?.('change', updateProfile);
    };
  }, [probe.webglAvailable, probe.isSoftwareGl]);

  if (!profile.enabled || contextLost) {
    return <PerformanceFallback />;
  }

  return (
    <Bva3DErrorBoundary fallback={<PerformanceFallback />}>
      <div
        ref={containerRef}
        data-testid="bva3d-background"
        data-bva-3d-background="true"
        data-tier={profile.tier}
        data-active-chapter="hero"
        data-marathi-phrase="none"
        data-marathi-mobile={isMobileViewport ? 'true' : 'false'}
        data-scroll-progress="0.00"
        data-whistle-source="single-source-bvaWhistleGeometry"
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none select-none overflow-hidden opacity-75 sm:opacity-100 transition-opacity duration-300"
      >
        <Canvas
          frameloop={profile.isSoftwareGl || isTabHidden ? 'demand' : 'always'}
          dpr={isMobileViewport ? Math.min(profile.dpr, 1.35) : profile.dpr}
          camera={{ fov: 38, near: 0.1, far: 60, position: [0, 0.12, 8.25] }}
          gl={{
            alpha: true,
            antialias: profile.antialias,
            powerPreference: isMobileViewport ? 'default' : 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.98,
            outputColorSpace: THREE.SRGBColorSpace
          }}
          style={{ width: '100%', height: '100%', pointerEvents: 'none' }}
          onCreated={({ gl, invalidate }) => {
            gl.setClearColor(0x000000, 0);
            const canvas = gl.domElement;
            const handleContextLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            canvas.addEventListener('webglcontextlost', handleContextLost, false);
            invalidate();
          }}
        >
          <Bva3DSceneContent
            routeKey={routeKey}
            profile={profile}
            isMobileViewport={isMobileViewport}
            containerRef={containerRef}
          />
        </Canvas>
      </div>
    </Bva3DErrorBoundary>
  );
};
