import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface GoldenBlueFlowRibbonsProps {
  ribbonCount: number;
  ribbonSegments: number;
  ribbonGroupRef: React.RefObject<THREE.Group | null>;
  ribbonShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
}

const FLOW_RIBBON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  uniform float uTime;
  uniform float uScroll;
  uniform float uEnergy;
  uniform float uTimelineMode;
  uniform float uPhase;
  uniform float uTimelineY;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Gentle organic ribbon wave in standard chapters, flattening smoothly into
    // sleek parallel timeline progression tracks when uTimelineMode approaches 1.0 (History)
    float waveAmp = mix(1.0, 0.14, uTimelineMode);
    float wave = sin(uv.x * 8.5 + uTime * 0.72 + uScroll * 6.0 + uPhase) * 0.12 * uEnergy * waveAmp;
    float wave2 = cos(uv.x * 4.5 - uTime * 0.52 + uPhase * 1.4) * 0.065 * uEnergy * waveAmp;

    pos.y = mix(pos.y + wave, uTimelineY + wave, uTimelineMode * 0.72);
    pos.z += wave2;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLOW_RIBBON_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  uniform float uTime;
  uniform float uScroll;
  uniform float uEnergy;
  uniform float uTimelineMode;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - abs(dot(normalize(vNormalView), viewDir)), 2.1);

    // Flowing light-trail pulse along the ribbon
    float pulse = 0.5 + 0.5 * sin(vUv.x * 12.0 - uTime * 1.45 - uScroll * 10.5);
    float streak = smoothstep(0.68, 0.98, pulse) * (0.34 + 0.34 * uEnergy);

    // Subtle chronological era ticks along the ribbon during History (uTimelineMode)
    float tickWave = 0.5 + 0.5 * cos(vUv.x * 38.0);
    float timelineTick = smoothstep(0.92, 0.995, tickWave) * uTimelineMode * 0.55;

    vec3 baseCol = mix(uColorA, uColorB, smoothstep(0.14, 0.86, vUv.x));
    vec3 glassSpec = vec3(0.96, 0.85, 0.34) * (fresnel * 0.24 + streak * 0.3 + timelineTick * 0.45);
    vec3 finalCol = baseCol + glassSpec;

    float endFade = smoothstep(0.0, 0.13, vUv.x) * smoothstep(1.0, 0.87, vUv.x);
    float alpha = (0.10 + fresnel * 0.22 + streak * 0.14 + timelineTick * 0.20) * endFade * uOpacity;
    gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.30));
  }
`;

/**
 * Golden-Yellow Glass Ribbons & Deep Navy-Blue Motion Lines:
 * - Slim, refined golden-yellow (#D4A000 / #FFEB00) and deep dark-blue (#0A1B42) pathways
 *   that keep typography razor-sharp while extending BVA's visual identity across scroll chapters.
 * - Morphs gracefully into sleek horizontal timeline progression paths with chronological ticks
 *   during the Party History chapter (`uTimelineMode`).
 */
export const GoldenBlueFlowRibbons: React.FC<GoldenBlueFlowRibbonsProps> = ({
  ribbonCount,
  ribbonSegments,
  ribbonGroupRef,
  ribbonShadersRef
}) => {
  const ribbons = useMemo(() => {
    const specs = [
      {
        radius: 0.034,
        colorA: '#0A1B42',
        colorB: '#D4A000',
        phase: 0.0,
        timelineY: 0.95,
        pts: [
          new THREE.Vector3(-8.5, -1.9, -2.5),
          new THREE.Vector3(-3.9, -0.62, -1.75),
          new THREE.Vector3(0.25, 0.82, -1.42),
          new THREE.Vector3(4.3, -0.4, -1.95),
          new THREE.Vector3(8.6, 1.35, -2.8)
        ]
      },
      {
        radius: 0.026,
        colorA: '#D4A000',
        colorB: '#FFEB00',
        phase: 1.4,
        timelineY: 0.22,
        pts: [
          new THREE.Vector3(-8.3, 1.65, -2.8),
          new THREE.Vector3(-3.5, 0.62, -1.95),
          new THREE.Vector3(0.55, -0.76, -1.55),
          new THREE.Vector3(4.6, 0.82, -1.85),
          new THREE.Vector3(8.6, -1.15, -2.65)
        ]
      },
      {
        radius: 0.024,
        colorA: '#0A1B42',
        colorB: '#073997',
        phase: 2.6,
        timelineY: -0.52,
        pts: [
          new THREE.Vector3(-7.8, -0.3, -3.2),
          new THREE.Vector3(-2.7, 1.48, -2.35),
          new THREE.Vector3(1.85, 0.22, -1.98),
          new THREE.Vector3(5.85, -1.4, -2.58),
          new THREE.Vector3(8.8, 0.28, -3.35)
        ]
      },
      {
        radius: 0.016,
        colorA: '#D4A000',
        colorB: '#0A1B42',
        phase: 3.9,
        timelineY: -1.18,
        pts: [
          new THREE.Vector3(-8.1, 0.56, -2.05),
          new THREE.Vector3(-3.1, -1.3, -1.56),
          new THREE.Vector3(1.42, 1.1, -1.46),
          new THREE.Vector3(5.25, 0.08, -1.85),
          new THREE.Vector3(8.5, 1.62, -2.35)
        ]
      }
    ].slice(0, Math.max(ribbonCount, 0));

    return specs.map((spec, idx) => {
      const curve = new THREE.CatmullRomCurve3(spec.pts, false, 'catmullrom', 0.48);
      const geo = new THREE.TubeGeometry(curve, Math.max(ribbonSegments, 40), spec.radius, 8, false);
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLOW_RIBBON_VERTEX,
        fragmentShader: FLOW_RIBBON_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uScroll: { value: 0 },
          uEnergy: { value: 1.0 },
          uTimelineMode: { value: 0.0 },
          uOpacity: { value: 0.7 },
          uPhase: { value: spec.phase },
          uTimelineY: { value: spec.timelineY },
          uColorA: { value: new THREE.Color(spec.colorA) },
          uColorB: { value: new THREE.Color(spec.colorB) }
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      return { id: `bva-flow-ribbon-${idx}`, geo, mat };
    });
  }, [ribbonCount, ribbonSegments]);

  useEffect(() => {
    ribbonShadersRef.current = ribbons.map((r) => r.mat);
    return () => {
      ribbonShadersRef.current = [];
      ribbons.forEach((r) => {
        r.geo.dispose();
        r.mat.dispose();
      });
    };
  }, [ribbons, ribbonShadersRef]);

  return (
    <group ref={ribbonGroupRef} name="BVA_GoldenBlueFlowRibbons">
      {ribbons.map((item) => (
        <mesh key={item.id} geometry={item.geo} material={item.mat} />
      ))}
    </group>
  );
};
