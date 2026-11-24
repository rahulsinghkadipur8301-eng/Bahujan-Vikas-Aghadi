import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BvaEmblem } from '../BvaEmblem';

interface Whistle3DEmblemProps {
  className?: string;
  size?: number;
  interactive?: boolean;
  showExportGlb?: boolean;
}

/**
 * Procedural PBR 3D representation of the Bahujan Vikas Aaghadi (BVA) Whistle Election Symbol,
 * modeled faithfully after the official /bva_logo_transparent.png silhouette:
 * - Cylindrical chamfered whistle chamber
 * - Stepped tapered mouthpiece duct
 * - Top sound fipple window & inner pea cavity sphere
 * - Swivel eyelet ring & keyring loop
 * - Royal Blue (#073997) metallic body + Brass Gold (#D7B45B) & Party Yellow (#FFEB00) bezel accents
 * - Software-GL guard (SwiftShader/llvmpipe) & static 2D <BvaEmblem /> fallback
 */
export function buildBvaWhistleGroup(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'BVA_Whistle_Emblem';

  const royalBlueMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#073997'),
    metalness: 0.72,
    roughness: 0.24,
  });

  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D7B45B'),
    metalness: 0.88,
    roughness: 0.22,
  });

  const yellowEnamelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFEB00'),
    metalness: 0.35,
    roughness: 0.32,
  });

  const cavityMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0A183D'),
    metalness: 0.4,
    roughness: 0.55,
  });

  // 1. Main whistle side profile extruded with smooth bevels (chamber + angled mouthpiece)
  const profile = new THREE.Shape();
  profile.absarc(0, 0, 0.72, -Math.PI * 0.65, Math.PI * 0.52, false);
  profile.lineTo(1.18, 0.78);
  profile.lineTo(1.26, 0.38);
  profile.lineTo(0.68, 0.14);
  profile.absarc(0, 0, 0.72, 0.19, -Math.PI * 0.65, true);

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 0.54,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 32,
  });
  bodyGeo.translate(0, 0, -0.27);
  const bodyMesh = new THREE.Mesh(bodyGeo, royalBlueMat);
  bodyMesh.name = 'WhistleBody';
  group.add(bodyMesh);

  // 2. Stepped top sound-window plate (gold chamfer)
  const slotPlateGeo = new THREE.BoxGeometry(0.42, 0.14, 0.50);
  const slotPlate = new THREE.Mesh(slotPlateGeo, goldAccentMat);
  slotPlate.position.set(0.54, 0.66, 0);
  slotPlate.rotation.z = 0.08;
  group.add(slotPlate);

  // Dark acoustic window recess
  const apertureGeo = new THREE.BoxGeometry(0.24, 0.10, 0.34);
  const aperture = new THREE.Mesh(apertureGeo, cavityMat);
  aperture.position.set(0.54, 0.70, 0);
  aperture.rotation.z = 0.08;
  group.add(aperture);

  // 3. Front & Back metallic gold circular medallion trim rings around the chamber
  const ringGeo = new THREE.TorusGeometry(0.54, 0.055, 16, 48);
  const frontRing = new THREE.Mesh(ringGeo, goldAccentMat);
  frontRing.position.set(0, 0, 0.31);
  group.add(frontRing);

  const backRing = new THREE.Mesh(ringGeo, goldAccentMat);
  backRing.position.set(0, 0, -0.31);
  group.add(backRing);

  // Inner subtle yellow accent ring
  const innerRingGeo = new THREE.TorusGeometry(0.44, 0.028, 12, 48);
  const innerFront = new THREE.Mesh(innerRingGeo, yellowEnamelMat);
  innerFront.position.set(0, 0, 0.315);
  group.add(innerFront);

  const innerBack = new THREE.Mesh(innerRingGeo, yellowEnamelMat);
  innerBack.position.set(0, 0, -0.315);
  group.add(innerBack);

  // 4. Internal acoustic pea (gold sphere visible softly at edge)
  const peaGeo = new THREE.SphereGeometry(0.16, 20, 16);
  const pea = new THREE.Mesh(peaGeo, goldAccentMat);
  pea.position.set(0.05, -0.14, 0);
  group.add(pea);

  // 5. Rear eyelet & keyring assembly (iconic whistle silhouette detail)
  const lugGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.24, 20);
  lugGeo.rotateX(Math.PI / 2);
  const lug = new THREE.Mesh(lugGeo, royalBlueMat);
  lug.position.set(-0.74, -0.30, 0);
  group.add(lug);

  const keyRingGeo = new THREE.TorusGeometry(0.24, 0.042, 14, 36);
  const keyRing = new THREE.Mesh(keyRingGeo, goldAccentMat);
  keyRing.position.set(-0.92, -0.42, 0);
  keyRing.rotation.y = Math.PI * 0.18;
  group.add(keyRing);

  // 6. Subtle orbital golden hairline crest behind the whistle
  const crestArcGeo = new THREE.TorusGeometry(1.42, 0.014, 10, 80, Math.PI * 1.35);
  const crestArc = new THREE.Mesh(crestArcGeo, goldAccentMat);
  crestArc.rotation.z = -Math.PI * 0.18;
  crestArc.position.set(0.08, 0.04, -0.45);
  group.add(crestArc);

  group.scale.setScalar(0.92);
  return group;
}

export const Whistle3DEmblem: React.FC<Whistle3DEmblemProps> = ({
  className = '',
  size = 180,
  interactive = true,
  showExportGlb = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [webglReady, setWebglReady] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // WebGL support probe
    let glProbe: WebGLRenderingContext | null = null;
    try {
      const testCanvas = document.createElement('canvas');
      glProbe =
        (testCanvas.getContext('webgl2') as WebGLRenderingContext | null) ||
        (testCanvas.getContext('webgl') as WebGLRenderingContext | null);
    } catch {
      glProbe = null;
    }

    if (!glProbe) {
      setWebglReady(false);
      return;
    }

    let isSoftwareGl = false;
    try {
      const dbg = glProbe.getExtension('WEBGL_debug_renderer_info');
      const raw = dbg ? String(glProbe.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      isSoftwareGl = /SwiftShader|llvmpipe|Software Rasterizer|Apple Software/i.test(raw);
    } catch {
      isSoftwareGl = false;
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: isSoftwareGl ? 'default' : 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    setWebglReady(true);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0.25, 0.15, 5.1);

    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
    }

    // Lighting rig (warm gold rim + crisp royal key)
    const ambient = new THREE.AmbientLight('#FFFFFF', isSoftwareGl ? 1.4 : 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#FFFFFF', 2.4);
    keyLight.position.set(3.5, 4.5, 4.5);
    scene.add(keyLight);

    const goldRim = new THREE.PointLight('#FFEB00', 2.2, 12);
    goldRim.position.set(-2.5, -1.2, 2.5);
    scene.add(goldRim);

    const royalFill = new THREE.PointLight('#3B82F6', 1.8, 12);
    royalFill.position.set(2.5, 2.2, -1.5);
    scene.add(royalFill);

    const whistle = buildBvaWhistleGroup();
    whistle.rotation.set(0.14, -0.38, 0.05);
    scene.add(whistle);

    // Subtle pointer reaction without disturbing leader faces
    const onPointerMove = (e: PointerEvent) => {
      if (!interactive || reducedMotion) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      if (!reducedMotion) {
        const targetRotY = -0.35 + Math.sin(elapsed * 0.7) * 0.22 + pointerRef.current.x * 0.35;
        const targetRotX = 0.14 + Math.cos(elapsed * 0.5) * 0.08 + pointerRef.current.y * 0.18;
        whistle.rotation.y += (targetRotY - whistle.rotation.y) * Math.min(1, dt * 4);
        whistle.rotation.x += (targetRotX - whistle.rotation.x) * Math.min(1, dt * 4);
        whistle.position.y = Math.sin(elapsed * 1.4) * 0.055;
        keyLight.position.x = 3.5 + pointerRef.current.x * 1.6;
        keyLight.position.y = 4.5 - pointerRef.current.y * 1.2;
      }

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderer.render(scene, camera);
    if (!reducedMotion) {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      whistle.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      if (envRT) envRT.dispose();
      if (pmremGenerator) pmremGenerator.dispose();
      renderer.dispose();
    };
  }, [size, interactive, reducedMotion]);

  const handleDownloadGlb = async () => {
    try {
      const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
      const exporter = new GLTFExporter();
      const group = buildBvaWhistleGroup();
      exporter.parse(
        group,
        (result) => {
          const blob =
            result instanceof ArrayBuffer
              ? new Blob([result], { type: 'model/gltf-binary' })
              : new Blob([JSON.stringify(result)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'bva-whistle.glb';
          a.click();
          URL.revokeObjectURL(url);
        },
        () => {},
        { binary: true }
      );
    } catch {
      // ignore export failure
    }
  };

  return (
    <div className={`relative inline-flex flex-col items-center justify-center ${className}`}>
      <div
        ref={mountRef}
        style={{ width: `${size}px`, height: `${size}px` }}
        className="relative flex items-center justify-center"
        aria-label="3D BVA Whistle Election Symbol"
      >
        {webglReady === false && (
          <BvaEmblem variant="hero" size={Math.round(size * 0.5)} priority={true} />
        )}
      </div>
      {showExportGlb && (
        <button
          type="button"
          onClick={handleDownloadGlb}
          className="mt-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-mono font-bold text-[#073997] border border-slate-300 cursor-pointer"
        >
          Export bva-whistle.glb
        </button>
      )}
    </div>
  );
};
