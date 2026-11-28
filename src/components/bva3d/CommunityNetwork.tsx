import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

interface CommunityNetworkProps {
  orbitalRingCount: number;
  networkGroupRef: React.RefObject<THREE.Group | null>;
  auraMaterialRef: React.MutableRefObject<THREE.ShaderMaterial | null>;
  ringMaterialsRef: React.MutableRefObject<THREE.MeshBasicMaterial[]>;
}

const AURA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURA_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uWarmth;

  void main() {
    vec2 centered = vUv - vec2(0.5);
    float dist = length(centered) * 2.0;
    float pulse = 0.94 + 0.06 * sin(uTime * 1.1);

    float coreGlow = exp(-dist * dist * 4.5) * 0.34 * pulse;
    float navyRing = smoothstep(0.60, 0.34, dist) * smoothstep(0.18, 0.44, dist) * 0.18;

    vec3 goldCol = vec3(0.831, 0.627, 0.0);
    vec3 deepNavy = vec3(0.039, 0.106, 0.259);
    vec3 col = mix(deepNavy, goldCol, clamp(0.68 * uWarmth - navyRing * 0.9, 0.25, 0.88));

    float alpha = (coreGlow + navyRing) * smoothstep(1.0, 0.42, dist) * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.36));
  }
`;

/**
 * Clean atmospheric aura & subtle BVA golden-yellow / deep-navy orbital rings
 * framing the persistent 3D whistle without human figures or cluttered nodes.
 */
export const CommunityNetwork: React.FC<CommunityNetworkProps> = ({
  orbitalRingCount,
  networkGroupRef,
  auraMaterialRef,
  ringMaterialsRef
}) => {
  const { auraGeo, auraMat, rings } = useMemo(() => {
    const aGeo = new THREE.PlaneGeometry(5.6, 5.6);
    const aMat = new THREE.ShaderMaterial({
      vertexShader: AURA_VERTEX,
      fragmentShader: AURA_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.45 },
        uWarmth: { value: 0.95 }
      },
      transparent: true,
      depthWrite: false
    });

    const ringSpecs = [
      {
        radius: 1.82,
        tube: 0.0085,
        color: '#D4A000',
        rot: [0.24, 0.14, 0] as [number, number, number]
      },
      {
        radius: 2.52,
        tube: 0.0075,
        color: '#0A1B42',
        rot: [-0.2, 0.24, 0.14] as [number, number, number]
      },
      {
        radius: 3.18,
        tube: 0.0065,
        color: '#073997',
        rot: [0.16, -0.2, -0.1] as [number, number, number]
      }
    ].slice(0, Math.max(orbitalRingCount, 0));

    const builtRings = ringSpecs.map((spec, idx) => ({
      id: `community-ring-${idx}`,
      rot: spec.rot,
      geo: new THREE.TorusGeometry(spec.radius, spec.tube, 8, 84),
      mat: new THREE.MeshBasicMaterial({
        color: new THREE.Color(spec.color),
        transparent: true,
        opacity: 0.2,
        depthWrite: false
      })
    }));

    return {
      auraGeo: aGeo,
      auraMat: aMat,
      rings: builtRings
    };
  }, [orbitalRingCount]);

  useEffect(() => {
    auraMaterialRef.current = auraMat;
    ringMaterialsRef.current = rings.map((r) => r.mat);

    return () => {
      auraMaterialRef.current = null;
      ringMaterialsRef.current = [];

      auraGeo.dispose();
      auraMat.dispose();
      rings.forEach((r) => {
        r.geo.dispose();
        r.mat.dispose();
      });
    };
  }, [auraGeo, auraMat, rings, auraMaterialRef, ringMaterialsRef]);

  return (
    <group ref={networkGroupRef} name="BVA_WhistleOrbitalAura">
      <mesh geometry={auraGeo} material={auraMat} position={[0, 0, -0.78]} />
      {rings.map((ring) => (
        <mesh key={ring.id} geometry={ring.geo} material={ring.mat} rotation={ring.rot} />
      ))}
    </group>
  );
};
