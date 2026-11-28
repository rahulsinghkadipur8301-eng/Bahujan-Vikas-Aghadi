import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  BVA_DEEP_NAVY_HEX,
  BVA_ROYAL_BLUE_HEX,
  BVA_WHISTLE_GOLD_HEX
} from './WhistleMaterial';

const BRIDGE_TRAIL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uEnergy;
  uniform float uPhase;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float flex = smoothstep(0.0, 0.85, uv.x);
    pos.y += sin(uv.x * 5.2 - uTime * 0.9 + uPhase) * 0.06 * flex * uEnergy;
    pos.z += cos(uv.x * 4.0 + uTime * 0.65 + uPhase) * 0.045 * flex * uEnergy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const BRIDGE_TRAIL_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  void main() {
    float startFade = smoothstep(0.0, 0.1, vUv.x);
    float tailFade = smoothstep(1.0, 0.2, vUv.x);
    float pulse = 0.56 + 0.44 * sin(vUv.x * 11.0 - uTime * 1.8);
    vec3 col = mix(uColorA, uColorB, smoothstep(0.18, 0.88, vUv.x));
    float alpha = startFade * tailFade * pulse * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.36));
  }
`;

interface WhistleBridgeFilamentsProps {
  bridgeShadersRef: React.MutableRefObject<THREE.ShaderMaterial[]>;
}

/**
 * Restrained Connected Extension Filaments:
 * Subtle deep dark-blue (#0A1B42) and dark-yellow (#D4A000) light trails anchored just
 * outside the canonical BVA whistle silhouette so it connects organically with the
 * surrounding people-network and regional pathways without modifying the whistle model itself.
 */
export const NavyBlueWhistleLines: React.FC<WhistleBridgeFilamentsProps> = ({
  bridgeShadersRef
}) => {
  const trails = useMemo(() => {
    const specs = [
      {
        id: 'whistle-bridge-navy-mouthpiece',
        colorA: BVA_DEEP_NAVY_HEX,
        colorB: BVA_ROYAL_BLUE_HEX,
        phase: 0.2,
        radius: 0.009,
        pts: [
          new THREE.Vector3(1.52, 0.56, -0.06),
          new THREE.Vector3(2.45, 0.82, -0.28),
          new THREE.Vector3(3.62, 0.88, -0.66),
          new THREE.Vector3(4.85, 0.58, -1.1)
        ]
      },
      {
        id: 'whistle-bridge-gold-throat',
        colorA: BVA_WHISTLE_GOLD_HEX,
        colorB: '#F4C946',
        phase: 1.7,
        radius: 0.0085,
        pts: [
          new THREE.Vector3(1.45, 0.22, -0.08),
          new THREE.Vector3(2.35, 0.12, -0.38),
          new THREE.Vector3(3.48, -0.24, -0.82),
          new THREE.Vector3(4.7, -0.76, -1.28)
        ]
      },
      {
        id: 'whistle-bridge-navy-tail',
        colorA: BVA_DEEP_NAVY_HEX,
        colorB: BVA_WHISTLE_GOLD_HEX,
        phase: 3.1,
        radius: 0.009,
        pts: [
          new THREE.Vector3(-1.38, -0.72, -0.06),
          new THREE.Vector3(-2.32, -0.94, -0.32),
          new THREE.Vector3(-3.55, -0.8, -0.76),
          new THREE.Vector3(-4.85, -0.34, -1.22)
        ]
      }
    ];

    return specs.map((spec) => {
      const curve = new THREE.CatmullRomCurve3(spec.pts, false, 'catmullrom', 0.45);
      const geo = new THREE.TubeGeometry(curve, 40, spec.radius, 6, false);
      const mat = new THREE.ShaderMaterial({
        vertexShader: BRIDGE_TRAIL_VERTEX,
        fragmentShader: BRIDGE_TRAIL_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uEnergy: { value: 1.0 },
          uOpacity: { value: 0.3 },
          uPhase: { value: spec.phase },
          uColorA: { value: new THREE.Color(spec.colorA) },
          uColorB: { value: new THREE.Color(spec.colorB) }
        },
        transparent: true,
        depthWrite: false
      });
      return { id: spec.id, geo, mat };
    });
  }, []);

  useEffect(() => {
    bridgeShadersRef.current = trails.map((t) => t.mat);
    return () => {
      bridgeShadersRef.current = [];
      trails.forEach((t) => {
        t.geo.dispose();
        t.mat.dispose();
      });
    };
  }, [trails, bridgeShadersRef]);

  return (
    <group name="Whistle_ConnectedExtensionFilaments">
      {trails.map((trail) => (
        <mesh key={trail.id} geometry={trail.geo} material={trail.mat} />
      ))}
    </group>
  );
};
