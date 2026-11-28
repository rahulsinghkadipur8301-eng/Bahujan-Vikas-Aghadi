import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface GoldenBlueParticlesProps {
  particleCount: number;
  particlesGroupRef: React.RefObject<THREE.Group | null>;
  pointsMaterialRef: React.MutableRefObject<THREE.ShaderMaterial | null>;
}

const PARTICLE_VERTEX = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aTint;
  varying float vTint;
  varying float vAlpha;
  uniform float uTime;
  uniform float uScroll;
  uniform float uIntensity;

  void main() {
    vTint = aTint;
    vec3 pos = position;
    pos.y += sin(uTime * 0.42 + aPhase + uScroll * 4.5) * 0.16;
    pos.x += cos(uTime * 0.34 + aPhase * 1.2) * 0.12;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aScale * (185.0 / max(-mvPos.z, 1.8)), 2.0, 12.5);
    vAlpha = (0.3 + 0.35 * sin(uTime * 1.1 + aPhase)) * uIntensity;
  }
`;

const PARTICLE_FRAGMENT = /* glsl */ `
  varying float vTint;
  varying float vAlpha;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;

    float glow = smoothstep(0.5, 0.06, dist);
    vec3 antiqueGold = vec3(0.82, 0.64, 0.11);
    vec3 royalBlue = vec3(0.03, 0.22, 0.59);
    vec3 softWhite = vec3(0.99, 0.96, 0.85);

    vec3 baseCol = mix(royalBlue, antiqueGold, smoothstep(0.2, 0.78, vTint));
    vec3 col = mix(baseCol, softWhite, smoothstep(0.88, 1.0, vTint) * 0.65);

    gl_FragColor = vec4(col, clamp(glow * vAlpha * 0.56, 0.0, 0.54));
  }
`;

function seededUnit(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Restrained Golden-Yellow (#C49A16) & Royal-Blue (#073997) Atmospheric Light Particles:
 * Strictly controlled particle budget for dignified political/civic atmosphere without visual clutter.
 */
export const GoldenBlueParticles: React.FC<GoldenBlueParticlesProps> = ({
  particleCount,
  particlesGroupRef,
  pointsMaterialRef
}) => {
  const { pointsGeo, pointsMat } = useMemo(() => {
    const count = Math.max(particleCount, 0);
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);
    const tints = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (seededUnit(i * 3 + 1) - 0.5) * 14.5;
      positions[i * 3 + 1] = (seededUnit(i * 3 + 2) - 0.5) * 7.8;
      positions[i * 3 + 2] = -0.8 - seededUnit(i * 3 + 3) * 4.8;
      scales[i] = 0.24 + seededUnit(i * 5 + 7) * 0.52;
      phases[i] = seededUnit(i * 7 + 11) * Math.PI * 2;
      tints[i] = seededUnit(i * 11 + 13);
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    pGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    pGeo.setAttribute('aTint', new THREE.BufferAttribute(tints, 1));

    const pMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uIntensity: { value: 0.72 }
      },
      transparent: true,
      depthWrite: false
    });

    return { pointsGeo: pGeo, pointsMat: pMat };
  }, [particleCount]);

  useEffect(() => {
    pointsMaterialRef.current = pointsMat;
    return () => {
      pointsMaterialRef.current = null;
      pointsGeo.dispose();
      pointsMat.dispose();
    };
  }, [pointsGeo, pointsMat, pointsMaterialRef]);

  return (
    <group ref={particlesGroupRef} name="BVA_GoldenBlueParticles">
      {particleCount > 0 && <points geometry={pointsGeo} material={pointsMat} />}
    </group>
  );
};
