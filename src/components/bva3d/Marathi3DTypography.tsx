import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import {
  BVA_MARATHI_PHRASES,
  MarathiPhraseUnitId
} from '../../utils/marathiTypographyMath';

export interface MarathiUnitHandle {
  group: THREE.Group | null;
  frontShader: THREE.ShaderMaterial | null;
  extrusionMats: THREE.MeshBasicMaterial[];
  haloShader: THREE.ShaderMaterial | null;
}

export type MarathiTypographyRefs = Record<MarathiPhraseUnitId, MarathiUnitHandle>;

interface Marathi3DTypographyProps {
  isMobile: boolean;
  isSoftwareGl: boolean;
  refs: React.MutableRefObject<MarathiTypographyRefs>;
}

interface PhraseVisualSpec {
  id: MarathiPhraseUnitId;
  lines: string[];
  variant: 'royal-gold-rim' | 'gold-navy-depth' | 'combined-finale';
  planeWidth: number;
  planeHeight: number;
  haloRadius: number;
  showContourRing: boolean;
}

const PHRASE_SPECS: readonly PhraseVisualSpec[] = [
  {
    id: 'appa',
    lines: [BVA_MARATHI_PHRASES.appa],
    variant: 'royal-gold-rim',
    planeWidth: 3.85,
    planeHeight: 1.05,
    haloRadius: 1.45,
    showContourRing: false
  },
  {
    id: 'dada',
    lines: [BVA_MARATHI_PHRASES.dada],
    variant: 'royal-gold-rim',
    planeWidth: 3.85,
    planeHeight: 1.05,
    haloRadius: 1.45,
    showContourRing: false
  },
  {
    id: 'bhoomiputra',
    lines: [BVA_MARATHI_PHRASES.bhoomiputra],
    variant: 'gold-navy-depth',
    planeWidth: 4.5,
    planeHeight: 1.25,
    haloRadius: 1.95,
    showContourRing: true
  },
  {
    id: 'vasaiVirarBhoomiputra',
    lines: [BVA_MARATHI_PHRASES.vasaiVirarBhoomiputra],
    variant: 'gold-navy-depth',
    planeWidth: 5.5,
    planeHeight: 1.22,
    haloRadius: 2.15,
    showContourRing: true
  },
  {
    id: 'combinedFinale',
    lines: [BVA_MARATHI_PHRASES.combinedTop, BVA_MARATHI_PHRASES.combinedBottom],
    variant: 'combined-finale',
    planeWidth: 5.8,
    planeHeight: 1.85,
    haloRadius: 2.35,
    showContourRing: true
  }
];

const TEXT_FRONT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TEXT_FRONT_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uShimmer;
  uniform vec3 uEdgeTint;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.02) discard;

    // Refined diagonal studio light sweep across embossed Devanagari strokes
    float sweepPos = fract(uShimmer * 0.16) * 2.2 - 0.6;
    float diag = vUv.x * 0.82 + vUv.y * 0.18;
    float glint = exp(-pow((diag - sweepPos) * 5.2, 2.0)) * 0.28;

    vec3 litColor = tex.rgb + uEdgeTint * glint;
    gl_FragColor = vec4(litColor, tex.a * uOpacity);
  }
`;

const HALO_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HALO_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uShowContours;
  uniform vec3 uColorGold;
  uniform vec3 uColorNavy;

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    // True unit-bounded ellipse so dist reaches 1.0 well inside the quad edges
    vec2 ell = vec2(centered.x * 1.05, centered.y * 1.12);
    float dist = length(ell);

    // Smooth boundary mask guaranteeing 0.0 alpha before quad borders
    float edgeMask = smoothstep(0.98, 0.62, max(abs(centered.x), abs(centered.y)));

    float radialSoft = smoothstep(0.95, 0.08, dist) * 0.28;
    float ringA = smoothstep(0.026, 0.0, abs(dist - 0.66)) * 0.34;
    float ringB = smoothstep(0.02, 0.0, abs(dist - 0.84)) * 0.22;

    // Subtle regional contour ripple for भूमिपुत्र / वसई-विरारचे भूमिपुत्र
    float angle = atan(ell.y, ell.x);
    float contourWave = sin(angle * 3.0 + uTime * 0.35) * 0.04;
    float contourRing = smoothstep(0.022, 0.0, abs(dist - (0.74 + contourWave))) * 0.36 * uShowContours;

    vec3 col = mix(uColorGold, uColorNavy, smoothstep(0.35, 0.88, dist));
    float alpha = (radialSoft + ringA + ringB + contourRing) * edgeMask * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.4));
  }
`;

/**
 * Renders genuine Marathi Devanagari typography onto an offscreen HTML5 2D canvas
 * using the browser's native HarfBuzz OpenType Indic shaper (`Noto Sans Devanagari`)
 * so every conjunct (`प्प`, `त्र`), shirorekha, and vowel matra (`ि`, `ू`, `े`) is 100% accurate.
 */
function paintMarathiCanvas(
  canvas: HTMLCanvasElement,
  spec: PhraseVisualSpec,
  mode: 'front' | 'extrusion'
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const isMultiLine = spec.lines.length > 1;
  const scaleRatio = w / 2048;

  const drawStyledLine = (
    text: string,
    yCenter: number,
    fontPx: number,
    styleKind: 'royal' | 'gold'
  ) => {
    ctx.font = `800 ${Math.round(fontPx * scaleRatio)}px "Noto Sans Devanagari", "Mukta", sans-serif`;

    if (mode === 'extrusion') {
      // Volumetric back-extrusion layer (deep navy-blue depth for royal & golden lettering)
      const extrudeColor = styleKind === 'gold' ? '#0C2150' : '#061334';
      ctx.fillStyle = extrudeColor;
      ctx.strokeStyle = extrudeColor;
      ctx.lineWidth = Math.max(4, Math.round(13 * scaleRatio));
      ctx.strokeText(text, w * 0.5, yCenter);
      ctx.fillText(text, w * 0.5, yCenter);
      return;
    }

    // Razor-sharp front face (zero Gaussian shadowBlur so Devanagari strokes never look smudged or blurred)
    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    if (styleKind === 'royal') {
      // Phrase 1 & 2 ("आपले अप्पा", "आपले दादा"): Deep royal-blue lettering + crisp golden rim
      ctx.strokeStyle = '#D4A000';
      ctx.lineWidth = Math.max(3, Math.round(9 * scaleRatio));
      ctx.strokeText(text, w * 0.5, yCenter);

      const grad = ctx.createLinearGradient(0, yCenter - fontPx * 0.55 * scaleRatio, 0, yCenter + fontPx * 0.55 * scaleRatio);
      grad.addColorStop(0, '#18449E');
      grad.addColorStop(0.48, '#0A1B42');
      grad.addColorStop(1, '#071433');
      ctx.fillStyle = grad;
      ctx.fillText(text, w * 0.5, yCenter);
    } else {
      // Phrase 3 & Regional Identity ("भूमिपुत्र", "वसई-विरारचे भूमिपुत्र"): Golden-yellow lettering + deep navy detailing
      ctx.strokeStyle = '#0A1B42';
      ctx.lineWidth = Math.max(4, Math.round(12 * scaleRatio));
      ctx.strokeText(text, w * 0.5, yCenter);

      const grad = ctx.createLinearGradient(0, yCenter - fontPx * 0.55 * scaleRatio, 0, yCenter + fontPx * 0.55 * scaleRatio);
      grad.addColorStop(0, '#F5D35C');
      grad.addColorStop(0.5, '#D4A000');
      grad.addColorStop(1, '#9E7200');
      ctx.fillStyle = grad;
      ctx.fillText(text, w * 0.5, yCenter);
    }
    ctx.restore();

    // Inner specular highlight hairline on top bevel edge
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.strokeStyle = styleKind === 'gold' ? '#FFF6C4' : '#F4D26A';
    ctx.lineWidth = Math.max(1.5, Math.round(2.4 * scaleRatio));
    ctx.strokeText(text, w * 0.5, yCenter - Math.round(2 * scaleRatio));
    ctx.restore();
  };

  if (!isMultiLine) {
    const line = spec.lines[0];
    const basePx = line.length > 14 ? 148 : line.length > 9 ? 186 : 216;
    const styleKind = spec.variant === 'gold-navy-depth' ? 'gold' : 'royal';
    drawStyledLine(line, h * 0.52, basePx, styleKind);
  } else {
    // Combined Finale Monument:
    // Top line: "आपले अप्पा, आपले दादा" (Royal Blue + Golden Rim)
    // Decorative architectural gold/navy divider line
    // Bottom line: "वसई-विरारचे भूमिपुत्र" (Golden Yellow + Deep Navy Detailing)
    drawStyledLine(spec.lines[0], h * 0.31, 134, 'royal');

    if (mode === 'front') {
      const ruleY = h * 0.53;
      const ruleW = w * 0.44;
      const ruleGrad = ctx.createLinearGradient(w * 0.5 - ruleW * 0.5, ruleY, w * 0.5 + ruleW * 0.5, ruleY);
      ruleGrad.addColorStop(0, 'rgba(16, 40, 93, 0)');
      ruleGrad.addColorStop(0.25, 'rgba(16, 40, 93, 0.72)');
      ruleGrad.addColorStop(0.5, 'rgba(196, 154, 22, 0.95)');
      ruleGrad.addColorStop(0.75, 'rgba(16, 40, 93, 0.72)');
      ruleGrad.addColorStop(1, 'rgba(16, 40, 93, 0)');
      ctx.fillStyle = ruleGrad;
      ctx.fillRect(w * 0.5 - ruleW * 0.5, ruleY - Math.round(3 * scaleRatio), ruleW, Math.max(3, Math.round(6 * scaleRatio)));
    }

    drawStyledLine(spec.lines[1], h * 0.76, 146, 'gold');
  }
}

interface BuiltPhraseAssets {
  spec: PhraseVisualSpec;
  frontCanvas: HTMLCanvasElement;
  extrusionCanvas: HTMLCanvasElement;
  frontTex: THREE.CanvasTexture;
  extrusionTex: THREE.CanvasTexture;
  planeGeo: THREE.PlaneGeometry;
  haloGeo: THREE.PlaneGeometry;
  frontShader: THREE.ShaderMaterial;
  extrusionMats: THREE.MeshBasicMaterial[];
  haloShader: THREE.ShaderMaterial;
  sliceOffsets: Array<{ z: number; y: number }>;
}

/**
 * Dimensional 3D Marathi Devanagari Typography System inside the persistent R3F scene:
 * - Renders authentic Marathi phrases ("आपले अप्पा", "आपले दादा", "भूमिपुत्र",
 *   "वसई-विरारचे भूमिपुत्र", and the combined finale composition) with Noto Sans Devanagari
 * - True stepped 3D volumetric extrusion depth (6 layers desktop, 3 layers mobile)
 * - Diagonal studio golden specular shimmer shader + radial regional contour halos
 * - Dedicated mobile resolution & geometry budget; clean GPU disposal on unmount
 */
export const Marathi3DTypography: React.FC<Marathi3DTypographyProps> = ({
  isMobile,
  isSoftwareGl,
  refs
}) => {
  const { gl, invalidate } = useThree();

  const assets = useMemo<BuiltPhraseAssets[]>(() => {
    const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), isSoftwareGl ? 2 : 8);
    const texWidth = isMobile ? 1024 : 2048;
    const extrusionLayerCount = isMobile ? 3 : 6;

    return PHRASE_SPECS.map((spec) => {
      const texHeight = spec.lines.length > 1 ? Math.round(texWidth * 0.34) : Math.round(texWidth * 0.25);

      const frontCanvas = document.createElement('canvas');
      frontCanvas.width = texWidth;
      frontCanvas.height = texHeight;
      paintMarathiCanvas(frontCanvas, spec, 'front');

      const extrusionCanvas = document.createElement('canvas');
      extrusionCanvas.width = texWidth;
      extrusionCanvas.height = texHeight;
      paintMarathiCanvas(extrusionCanvas, spec, 'extrusion');

      const frontTex = new THREE.CanvasTexture(frontCanvas);
      frontTex.colorSpace = THREE.SRGBColorSpace;
      frontTex.anisotropy = maxAniso;
      frontTex.minFilter = THREE.LinearMipmapLinearFilter;
      frontTex.magFilter = THREE.LinearFilter;
      frontTex.needsUpdate = true;

      const extrusionTex = new THREE.CanvasTexture(extrusionCanvas);
      extrusionTex.colorSpace = THREE.SRGBColorSpace;
      extrusionTex.anisotropy = Math.min(maxAniso, 4);
      extrusionTex.minFilter = THREE.LinearMipmapLinearFilter;
      extrusionTex.magFilter = THREE.LinearFilter;
      extrusionTex.needsUpdate = true;

      const planeGeo = new THREE.PlaneGeometry(spec.planeWidth, spec.planeHeight);
      const haloGeo = new THREE.PlaneGeometry(spec.haloRadius * 2.5, spec.haloRadius * 1.35);

      const edgeTint =
        spec.variant === 'gold-navy-depth'
          ? new THREE.Color('#FFF1A8')
          : new THREE.Color('#E8C04A');

      const frontShader = new THREE.ShaderMaterial({
        vertexShader: TEXT_FRONT_VERTEX,
        fragmentShader: TEXT_FRONT_FRAGMENT,
        uniforms: {
          uMap: { value: frontTex },
          uOpacity: { value: 0 },
          uShimmer: { value: 0 },
          uEdgeTint: { value: edgeTint }
        },
        transparent: true,
        depthWrite: false
      });

      const sliceOffsets: Array<{ z: number; y: number }> = [];
      const extrusionMats: THREE.MeshBasicMaterial[] = [];
      for (let i = 1; i <= extrusionLayerCount; i++) {
        const frac = i / extrusionLayerCount;
        sliceOffsets.push({
          z: -0.024 * i,
          y: -0.008 * i
        });
        extrusionMats.push(
          new THREE.MeshBasicMaterial({
            map: extrusionTex,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            color: new THREE.Color().setRGB(
              0.92 - frac * 0.24,
              0.92 - frac * 0.24,
              0.96 - frac * 0.16
            )
          })
        );
      }

      const haloShader = new THREE.ShaderMaterial({
        vertexShader: HALO_VERTEX,
        fragmentShader: HALO_FRAGMENT,
        uniforms: {
          uOpacity: { value: 0 },
          uTime: { value: 0 },
          uShowContours: { value: spec.showContourRing ? 1.0 : 0.0 },
          uColorGold: { value: new THREE.Color('#C49A16') },
          uColorNavy: { value: new THREE.Color('#10285D') }
        },
        transparent: true,
        depthWrite: false
      });

      return {
        spec,
        frontCanvas,
        extrusionCanvas,
        frontTex,
        extrusionTex,
        planeGeo,
        haloGeo,
        frontShader,
        extrusionMats,
        haloShader,
        sliceOffsets
      };
    });
  }, [gl, isMobile, isSoftwareGl]);

  // Repaint canvases automatically once Noto Sans Devanagari finishes loading from Google Fonts
  useEffect(() => {
    let cancelled = false;
    const repaintAll = () => {
      if (cancelled) return;
      assets.forEach((asset) => {
        paintMarathiCanvas(asset.frontCanvas, asset.spec, 'front');
        paintMarathiCanvas(asset.extrusionCanvas, asset.spec, 'extrusion');
        asset.frontTex.needsUpdate = true;
        asset.extrusionTex.needsUpdate = true;
      });
      invalidate();
    };

    if (typeof document !== 'undefined' && document.fonts) {
      Promise.allSettled([
        document.fonts.load('800 120px "Noto Sans Devanagari"'),
        document.fonts.load('700 96px "Noto Sans Devanagari"'),
        document.fonts.ready
      ]).then(repaintAll);
    }

    return () => {
      cancelled = true;
    };
  }, [assets, invalidate]);

  // Register shader/material handles into mutable refs and dispose GPU resources cleanly on unmount
  useEffect(() => {
    assets.forEach((asset) => {
      const slot = refs.current[asset.spec.id];
      if (slot) {
        slot.frontShader = asset.frontShader;
        slot.extrusionMats = asset.extrusionMats;
        slot.haloShader = asset.haloShader;
      }
    });

    return () => {
      assets.forEach((asset) => {
        const slot = refs.current[asset.spec.id];
        if (slot) {
          slot.frontShader = null;
          slot.extrusionMats = [];
          slot.haloShader = null;
        }
        asset.planeGeo.dispose();
        asset.haloGeo.dispose();
        asset.frontTex.dispose();
        asset.extrusionTex.dispose();
        asset.frontShader.dispose();
        asset.extrusionMats.forEach((m) => m.dispose());
        asset.haloShader.dispose();
      });
    };
  }, [assets, refs]);

  return (
    <group name="BVA_Marathi_3D_Typography_System">
      {assets.map((asset) => (
        <group
          key={asset.spec.id}
          name={`Marathi3D_${asset.spec.id}`}
          visible={false}
          ref={(el) => {
            if (refs.current[asset.spec.id]) {
              refs.current[asset.spec.id].group = el;
            }
          }}
        >
          {/* Radial golden/navy studio aura & subtle regional contour ring */}
          <mesh
            geometry={asset.haloGeo}
            material={asset.haloShader}
            position={[0, 0, -0.18]}
            renderOrder={1}
          />

          {/* Volumetric stepped 3D extrusion depth stack (rendered back-to-front) */}
          {asset.sliceOffsets
            .slice()
            .reverse()
            .map((offset, revIdx) => {
              const origIdx = asset.sliceOffsets.length - 1 - revIdx;
              return (
                <mesh
                  key={`${asset.spec.id}-extrude-${origIdx}`}
                  geometry={asset.planeGeo}
                  material={asset.extrusionMats[origIdx]}
                  position={[0, offset.y, offset.z]}
                  renderOrder={2 + revIdx}
                />
              );
            })}

          {/* Primary illuminated front Devanagari glyph plane with golden edge sheen */}
          <mesh
            geometry={asset.planeGeo}
            material={asset.frontShader}
            position={[0, 0, 0.02]}
            renderOrder={12}
          />
        </group>
      ))}
    </group>
  );
};
