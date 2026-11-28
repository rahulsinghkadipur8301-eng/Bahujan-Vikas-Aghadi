import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Lang } from '../../data/dossier/types';
import {
  buildBvaWhistleModel,
  computeWhistleCameraDistance,
  evaluateWhistleOpeningPose,
  WHISTLE_OPENING_DURATION_MS,
  WHISTLE_SETTLED_ROT_X,
  WHISTLE_SETTLED_ROT_Y
} from './bvaWhistleGeometry';

interface Whistle3DCanvasProps {
  lang: Lang;
  className?: string;
  /**
   * 'about' -> Prominent unclipped centerpiece emblem (Mobile 240px, Tablet 330px, Desktop 440px)
   * 'hero'  -> Focal emblem size
   * 'compact' -> Inline compact emblem
   */
  variant?: 'about' | 'hero' | 'compact';
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  color: string;
  shape: 'streamer' | 'rect' | 'star' | 'circle' | 'diamond';
  life: number;
  maxLife: number;
}

interface ShockwaveRing {
  radius: number;
  maxRadius: number;
  color: string;
  lineWidth: number;
  alpha: number;
  delay: number;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function isLowPerformanceDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    ?.saveData;
  return Boolean(saveData || (typeof mem === 'number' && mem <= 2) || (typeof cores === 'number' && cores <= 2));
}

/**
 * Plays a crisp party-popper "POP!" transient layered into a mild, pleasant metallic whistle chime.
 */
function playMildWhistleSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // 1. Crisp Party-Popper "POP!" burst
    const noiseLen = Math.floor(ctx.sampleRate * 0.09);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const noiseData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      noiseData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.018));
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(1450, now);
    noiseFilter.Q.setValueAtTime(0.85, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.22, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start(now);

    const popThump = ctx.createOscillator();
    const popGain = ctx.createGain();
    popThump.type = 'sine';
    popThump.frequency.setValueAtTime(210, now);
    popThump.frequency.exponentialRampToValueAtTime(52, now + 0.065);
    popGain.gain.setValueAtTime(0.18, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    popThump.connect(popGain);
    popGain.connect(ctx.destination);
    popThump.start(now);
    popThump.stop(now + 0.075);

    // 2. Mild pea-whistle chime
    const whistleStart = now + 0.035;
    const mainOsc = ctx.createOscillator();
    const overtoneOsc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const masterGain = ctx.createGain();

    mainOsc.type = 'sine';
    mainOsc.frequency.setValueAtTime(2280, whistleStart);
    mainOsc.frequency.exponentialRampToValueAtTime(2580, whistleStart + 0.08);
    mainOsc.frequency.setValueAtTime(2540, whistleStart + 0.24);
    mainOsc.frequency.exponentialRampToValueAtTime(2360, whistleStart + 0.44);

    overtoneOsc.type = 'triangle';
    overtoneOsc.frequency.setValueAtTime(5080, whistleStart);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.018, whistleStart);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(26, whistleStart);
    lfoGain.gain.setValueAtTime(42, whistleStart);
    lfo.connect(lfoGain);
    lfoGain.connect(mainOsc.frequency);

    masterGain.gain.setValueAtTime(0.0001, whistleStart);
    masterGain.gain.linearRampToValueAtTime(0.078, whistleStart + 0.045);
    masterGain.gain.setValueAtTime(0.07, whistleStart + 0.28);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, whistleStart + 0.48);

    mainOsc.connect(masterGain);
    overtoneOsc.connect(overtoneGain);
    overtoneGain.connect(masterGain);
    masterGain.connect(ctx.destination);

    mainOsc.start(whistleStart);
    overtoneOsc.start(whistleStart);
    lfo.start(whistleStart);

    mainOsc.stop(whistleStart + 0.5);
    overtoneOsc.stop(whistleStart + 0.5);
    lfo.stop(whistleStart + 0.5);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 750);
  } catch {
    // Ignore autoplay/audio-context restrictions gracefully
  }
}

function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(3, 10, 34, 0.42)');
  grad.addColorStop(0.45, 'rgba(3, 10, 34, 0.2)');
  grad.addColorStop(0.78, 'rgba(3, 10, 34, 0.05)');
  grad.addColorStop(1, 'rgba(3, 10, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function disposeObjectTree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => m?.dispose());
    }
  });
}

const SIZE_CLASSES: Record<NonNullable<Whistle3DCanvasProps['variant']>, string> = {
  about: 'w-[250px] h-[250px] sm:w-[330px] sm:h-[330px] lg:w-[440px] lg:h-[440px]',
  hero: 'w-[250px] h-[250px] sm:w-[340px] sm:h-[340px] lg:w-[460px] lg:h-[460px]',
  compact: 'w-[150px] h-[150px] sm:w-[184px] sm:h-[184px]'
};

/**
 * Custom Two-Sided 3D BVA Whistle Emblem (Royal Blue #073997 + Dual-Side Embossed Globe Medallions):
 * - Lazy-loads optimized /models/bva_whistle.glb via GLTFLoader (with procedural fallback)
 * - Exact THREE.Box3 / BoundingSphere camera fit guarantees zero cropping across 360px–2560px viewports
 * - 6-stage opening sequence: 3/4 intro -> front globe -> side thickness -> back globe -> settle -> gentle ambient motion
 * - Desktop: pointer-responsive tilt + smooth inertial drag + reversible scroll-linked tilt
 * - Mobile: gentle automated motion, touch-action pan-y (never blocks scrolling), low-perf & WebGL static preview fallback
 * - Click/tap: real-time 2D canvas party-popper confetti burst + mild acoustic whistle chime
 */
export const Whistle3DCanvas: React.FC<Whistle3DCanvasProps> = ({
  lang,
  className = '',
  variant = 'about'
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement>(null);
  const [webglReady, setWebglReady] = useState(true);
  const [modelSource, setModelSource] = useState<'loading' | 'glb' | 'procedural' | 'static'>('loading');
  const [activeBurstCount, setActiveBurstCount] = useState(0);

  const scheduleRenderRef = useRef<(() => void) | null>(null);
  const confettiStateRef = useRef<{
    pieces: ConfettiPiece[];
    rings: ShockwaveRing[];
    flashAlpha: number;
    rafId: number;
    running: boolean;
  }>({
    pieces: [],
    rings: [],
    flashAlpha: 0,
    rafId: 0,
    running: false
  });

  const stateRef = useRef({
    isVisible: true,
    hasEnteredViewport: false,
    isDragging: false,
    userInteracted: false,
    movedDistance: 0,
    lastX: 0,
    lastY: 0,
    velY: 0,
    velX: 0,
    rotY: WHISTLE_SETTLED_ROT_Y,
    rotX: WHISTLE_SETTLED_ROT_X,
    targetRotY: WHISTLE_SETTLED_ROT_Y,
    targetRotX: WHISTLE_SETTLED_ROT_X,
    scrollOffsetY: 0,
    scrollOffsetX: 0,
    scrollFloatY: 0,
    hoverOffsetX: 0,
    hoverOffsetY: 0,
    kickScale: 1,
    kickRotZ: 0,
    openingStartMs: 0,
    openingComplete: prefersReducedMotion()
  });

  const startConfettiLoop = () => {
    const cs = confettiStateRef.current;
    if (cs.running) return;
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(Math.round(rect.width), 520);
    const h = Math.max(Math.round(rect.height), 520);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    cs.running = true;
    const cx = w / 2;
    const cy = h / 2;

    const drawFivePointStar = (c: CanvasRenderingContext2D, r: number) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const ang = (Math.PI / 5) * i - Math.PI / 2;
        const sx = Math.cos(ang) * rad;
        const sy = Math.sin(ang) * rad;
        if (i === 0) c.moveTo(sx, sy);
        else c.lineTo(sx, sy);
      }
      c.closePath();
      c.fill();
    };

    const tick = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (cs.flashAlpha > 0.01) {
        const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 96);
        grad.addColorStop(0, `rgba(255, 235, 0, ${cs.flashAlpha})`);
        grad.addColorStop(0.45, `rgba(215, 180, 91, ${cs.flashAlpha * 0.55})`);
        grad.addColorStop(1, 'rgba(7, 57, 151, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 96, 0, Math.PI * 2);
        ctx.fill();
        cs.flashAlpha *= 0.84;
      } else {
        cs.flashAlpha = 0;
      }

      for (let i = cs.rings.length - 1; i >= 0; i--) {
        const ring = cs.rings[i];
        if (ring.delay > 0) {
          ring.delay -= 1;
          continue;
        }
        ring.radius += (ring.maxRadius - ring.radius) * 0.14;
        ring.alpha *= 0.91;
        if (ring.alpha < 0.02) {
          cs.rings.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = ring.alpha;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = ring.lineWidth;
        ctx.beginPath();
        ctx.arc(cx, cy, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (let i = cs.pieces.length - 1; i >= 0; i--) {
        const p = cs.pieces[i];
        p.life += 1;
        if (p.life >= p.maxLife) {
          cs.pieces.splice(i, 1);
          continue;
        }
        p.vx *= 0.968;
        p.vy = p.vy * 0.968 + 0.32;
        p.x += p.vx + Math.sin(p.tilt) * 0.45;
        p.y += p.vy;
        p.rot += p.vRot;
        p.tilt += p.vTilt;

        const progress = p.life / p.maxLife;
        const alpha = progress < 0.7 ? 1 : Math.max(0, 1 - (progress - 0.7) / 0.3);
        const flutterScaleY = 0.35 + Math.abs(Math.cos(p.tilt)) * 0.65;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cx + p.x, cy + p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, flutterScaleY);
        ctx.fillStyle = p.color;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'star') {
          drawFivePointStar(ctx, p.w * 0.65);
        } else if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.h * 0.65);
          ctx.lineTo(p.w * 0.65, 0);
          ctx.lineTo(0, p.h * 0.65);
          ctx.lineTo(-p.w * 0.65, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 'streamer') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.h;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-p.w * 0.5, 0);
          ctx.quadraticCurveTo(0, Math.sin(p.tilt * 1.4) * 6, p.w * 0.5, 0);
          ctx.stroke();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      if (cs.pieces.length > 0 || cs.rings.length > 0 || cs.flashAlpha > 0.01) {
        cs.rafId = window.requestAnimationFrame(tick);
      } else {
        cs.running = false;
        ctx.clearRect(0, 0, w, h);
        setActiveBurstCount(0);
      }
    };

    cs.rafId = window.requestAnimationFrame(tick);
  };

  const triggerCelebration = () => {
    playMildWhistleSound();
    stateRef.current.kickScale = 1.18;
    stateRef.current.kickRotZ = 0.2;
    stateRef.current.targetRotY += 0.45;
    stateRef.current.openingComplete = true;
    stateRef.current.userInteracted = true;
    scheduleRenderRef.current?.();

    const palette = ['#FFEB00', '#073997', '#D7B45B', '#FF5E3A', '#38BDF8', '#22C55E', '#F472B6', '#FACC15'];
    const shapes: ConfettiPiece['shape'][] = ['streamer', 'rect', 'star', 'circle', 'diamond'];
    const total = 68;
    const cs = confettiStateRef.current;

    for (let i = 0; i < total; i++) {
      const isFountain = i < Math.floor(total * 0.7);
      const angle = isFountain
        ? -Math.PI * 0.9 + Math.random() * Math.PI * 0.8
        : (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.25;
      const speed = isFountain ? 7.5 + Math.random() * 8.5 : 5.5 + Math.random() * 7.0;
      const shape = shapes[i % shapes.length];
      cs.pieces.push({
        x: (Math.random() - 0.5) * 18,
        y: (Math.random() - 0.5) * 14,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isFountain ? 3.2 : 1.0),
        w: shape === 'streamer' ? 22 : shape === 'rect' ? 13 : shape === 'star' ? 14 : 10,
        h: shape === 'streamer' ? 4 : shape === 'rect' ? 7 : shape === 'star' ? 14 : 10,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.28,
        tilt: Math.random() * Math.PI * 2,
        vTilt: 0.14 + Math.random() * 0.16,
        color: palette[i % palette.length],
        shape,
        life: 0,
        maxLife: 62 + Math.floor(Math.random() * 34)
      });
    }

    cs.rings.push(
      { radius: 24, maxRadius: 175, color: '#FFEB00', lineWidth: 4.5, alpha: 0.95, delay: 0 },
      { radius: 18, maxRadius: 145, color: '#073997', lineWidth: 3.0, alpha: 0.85, delay: 4 }
    );
    cs.flashAlpha = 0.92;

    setActiveBurstCount(cs.pieces.length);
    startConfettiLoop();
  };

  useEffect(() => {
    const container = mountRef.current;
    const wrapper = wrapperRef.current;
    if (!container || !wrapper) return;

    const reducedMotion = prefersReducedMotion();
    const lowPerf = isLowPerformanceDevice();
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true
      });
    } catch {
      setWebglReady(false);
      setModelSource('static');
      return;
    }

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa/i.test(rendererName);

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 320;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, lowPerf ? 1.25 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio PBR environment reflections (RoomEnvironment)
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
    } catch {
      // Fall back to direct studio rig if PMREM fails
    }

    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);

    // Balanced studio rig tuned for #FFF033 Yellow & crisp Dark Blue (#0A1B42) fine-line borders on light canvases
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x162b5c, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffdf2, 2.05);
    keyLight.position.set(5.4, 6.2, 6.8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 1.15);
    fillLight.position.set(-5.6, 2.2, 4.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfff033, 1.35);
    rimLight.position.set(-3.2, 4.0, -6.2);
    scene.add(rimLight);

    const backFillLight = new THREE.DirectionalLight(0xfffbe6, 1.25);
    backFillLight.position.set(3.5, 2.5, -6.5);
    scene.add(backFillLight);

    const whistlePivot = new THREE.Group();
    scene.add(whistlePivot);

    let activeModelObj: THREE.Object3D | null = null;
    let safeRadius = 2.25;
    let isDisposed = false;
    let hasRequestedModel = false;

    const extraDisposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];

    // Grounded soft radial studio contact shadow beneath the whistle
    const shadowTex = createContactShadowTexture();
    let shadowMesh: THREE.Mesh | null = null;
    if (shadowTex) {
      extraDisposables.push(shadowTex);
      const shadowGeo = new THREE.PlaneGeometry(3.8, 2.1);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      });
      shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.rotation.x = -Math.PI / 2;
      shadowMesh.position.set(0, -1.42, 0);
      scene.add(shadowMesh);
      extraDisposables.push(shadowGeo, shadowMat);
    }

    const updateCameraFraming = (w: number, h: number) => {
      const aspect = Math.max(w / Math.max(h, 1), 0.5);
      camera.aspect = aspect;
      const safeDistance = computeWhistleCameraDistance({
        boundingSphereRadius: safeRadius,
        fovDeg: camera.fov,
        aspect,
        safetyMargin: 1.18
      });
      camera.position.set(0, 0.08, safeDistance);
      camera.lookAt(0, -0.02, 0);
      camera.updateProjectionMatrix();
    };

    const mountModelIntoPivot = (model: THREE.Object3D, source: 'glb' | 'procedural') => {
      if (isDisposed) {
        disposeObjectTree(model);
        return;
      }
      if (activeModelObj) {
        whistlePivot.remove(activeModelObj);
        disposeObjectTree(activeModelObj);
      }

      // Guarantee exact center pivot at (0,0,0) regardless of GLB transform hierarchy
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      box.getCenter(center);
      model.position.sub(center);

      whistlePivot.add(model);
      activeModelObj = model;

      whistlePivot.updateMatrixWorld(true);
      const centeredBox = new THREE.Box3().setFromObject(whistlePivot);
      const sphere = new THREE.Sphere();
      centeredBox.getBoundingSphere(sphere);
      safeRadius = Math.max(sphere.radius, 2.05);

      if (shadowMesh) {
        shadowMesh.position.y = centeredBox.min.y - 0.24;
      }

      const w = container.clientWidth || 320;
      const h = container.clientHeight || 320;
      updateCameraFraming(w, h);
      setModelSource(source);

      if (!reducedMotion && !stateRef.current.openingStartMs) {
        stateRef.current.openingStartMs = performance.now();
      }
      scheduleRender();
    };

    const loadWhistleModelLazily = () => {
      if (hasRequestedModel || isDisposed) return;
      hasRequestedModel = true;

      // Mount exact single-source canonical model synchronously so the showcase renders immediately with zero blank flash
      const { root: immediateRoot } = buildBvaWhistleModel();
      mountModelIntoPivot(immediateRoot, 'procedural');

      const loader = new GLTFLoader();
      loader.load(
        '/models/bva_whistle.glb?v=fff033-darkblue-v3',
        (gltf) => {
          if (isDisposed) {
            disposeObjectTree(gltf.scene);
            return;
          }
          // Preserve crisp PBR studio reflections on imported GLB materials
          gltf.scene.traverse((child) => {
            if (child instanceof THREE.Mesh && child.material) {
              const mats = Array.isArray(child.material) ? child.material : [child.material];
              mats.forEach((m) => {
                if (m instanceof THREE.MeshStandardMaterial) {
                  m.envMapIntensity = Math.max(m.envMapIntensity || 1, 1.15);
                }
              });
            }
          });
          mountModelIntoPivot(gltf.scene, 'glb');
        },
        undefined,
        () => {
          // Already mounted with identical single-source procedural model
        }
      );
    };

    // Expose debug pose setter on wrapper for automated multi-angle visual QA (front/profile/back)
    (wrapper as HTMLDivElement & { __setWhistlePose?: (rotY: number, rotX?: number) => void }).__setWhistlePose = (
      rotY: number,
      rotX = 0.08
    ) => {
      const st = stateRef.current;
      st.openingComplete = true;
      st.userInteracted = true;
      st.rotY = rotY;
      st.targetRotY = rotY;
      st.rotX = rotX;
      st.targetRotX = rotX;
      st.scrollOffsetY = 0;
      st.scrollOffsetX = 0;
      st.hoverOffsetX = 0;
      st.hoverOffsetY = 0;
      scheduleRender();
    };

    updateCameraFraming(width, height);

    // Pointer interaction (desktop tilt + smooth inertial drag + tap-to-celebrate; mobile pan-y safe)
    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.style.touchAction = 'pan-y';

    const onPointerDown = (e: PointerEvent) => {
      if (isCoarsePointer && e.pointerType === 'touch') {
        // On mobile, preserve effortless vertical page scrolling while allowing tap-to-whistle
        stateRef.current.isDragging = true;
        stateRef.current.movedDistance = 0;
        stateRef.current.lastX = e.clientX;
        stateRef.current.lastY = e.clientY;
        return;
      }
      stateRef.current.isDragging = true;
      stateRef.current.userInteracted = true;
      stateRef.current.openingComplete = true;
      stateRef.current.movedDistance = 0;
      stateRef.current.lastX = e.clientX;
      stateRef.current.lastY = e.clientY;
      stateRef.current.velY = 0;
      stateRef.current.velX = 0;
      dom.style.cursor = 'grabbing';
      try {
        dom.setPointerCapture(e.pointerId);
      } catch {
        // ignore capture error
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;

      if (stateRef.current.isDragging) {
        const dx = e.clientX - stateRef.current.lastX;
        const dy = e.clientY - stateRef.current.lastY;
        stateRef.current.movedDistance += Math.hypot(dx, dy);

        // On desktop (or horizontal touch swipe), smoothly spin with inertia without hijacking vertical scroll
        if (!isCoarsePointer || Math.abs(dx) > Math.abs(dy) * 1.25) {
          stateRef.current.targetRotY += dx * 0.011;
          stateRef.current.velY = dx * 0.0022;
          if (!isCoarsePointer) {
            stateRef.current.targetRotX = Math.max(
              -0.65,
              Math.min(0.65, stateRef.current.targetRotX + dy * 0.009)
            );
            stateRef.current.velX = dy * 0.0018;
          }
          stateRef.current.userInteracted = true;
          stateRef.current.openingComplete = true;
        }
        stateRef.current.lastX = e.clientX;
        stateRef.current.lastY = e.clientY;
      } else if (!reducedMotion && !isCoarsePointer) {
        stateRef.current.hoverOffsetY = nx * 0.16;
        stateRef.current.hoverOffsetX = ny * 0.09;
      }
      scheduleRender();
    };

    const onPointerLeave = () => {
      stateRef.current.hoverOffsetX = 0;
      stateRef.current.hoverOffsetY = 0;
      scheduleRender();
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasTap = stateRef.current.isDragging && stateRef.current.movedDistance < 12;
      stateRef.current.isDragging = false;
      dom.style.cursor = 'grab';
      try {
        dom.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      if (wasTap) {
        triggerCelebration();
      }
      scheduleRender();
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);

    // Controlled reversible scroll-linked rotation & subtle depth motion
    const onScroll = () => {
      if (reducedMotion || !stateRef.current.isVisible || !wrapper) return;
      const rect = wrapper.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const centerY = rect.top + rect.height / 2;
      const norm = Math.max(-1, Math.min(1, (centerY - vh * 0.5) / (vh * 0.65)));
      stateRef.current.scrollOffsetY = -norm * 0.55;
      stateRef.current.scrollOffsetX = norm * 0.11;
      stateRef.current.scrollFloatY = -norm * 0.06;
      scheduleRender();
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    // Pause rendering completely when off-screen & trigger lazy GLB loading when approaching viewport
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          const vis = Boolean(entry?.isIntersecting);
          stateRef.current.isVisible = vis;
          if (vis) {
            if (!stateRef.current.hasEnteredViewport) {
              stateRef.current.hasEnteredViewport = true;
              if (!reducedMotion) {
                stateRef.current.openingStartMs = performance.now();
              }
            }
            loadWhistleModelLazily();
            onScroll();
            scheduleRender();
          }
        },
        { rootMargin: '900px 0px' }
      );
      io.observe(wrapper);
    } else {
      loadWhistleModelLazily();
    }

    let frameId = 0;
    let isLoopRunning = false;
    let lastFrameTime = performance.now();

    const afterDrawSoftware = (cb: () => void) => {
      const gl2 = renderer?.getContext() as WebGL2RenderingContext | undefined;
      if (!gl2 || typeof gl2.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      const poll = () => {
        if (isDisposed) return;
        const status = sync && gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
        if (status === gl2.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl2.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const animate = () => {
      if (isDisposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const st = stateRef.current;
      if (!st.isVisible || document.hidden) {
        isLoopRunning = false;
        return;
      }

      let ambientWaveY = 0;
      let ambientFloatY = 0;
      let scaleVal = 1;
      let rotZVal = st.kickRotZ;

      if (!st.openingComplete && !reducedMotion && !isSoftwareGl && st.openingStartMs > 0) {
        const elapsed = now - st.openingStartMs;
        const pose = evaluateWhistleOpeningPose(elapsed);
        st.rotY = pose.rotY;
        st.rotX = pose.rotX;
        rotZVal += pose.rotZ;
        scaleVal = pose.scale;
        if (elapsed >= WHISTLE_OPENING_DURATION_MS) {
          st.openingComplete = true;
          st.rotY = WHISTLE_SETTLED_ROT_Y;
          st.targetRotY = WHISTLE_SETTLED_ROT_Y;
          st.rotX = WHISTLE_SETTLED_ROT_X;
          st.targetRotX = WHISTLE_SETTLED_ROT_X;
        }
      } else {
        if (!st.openingComplete) {
          st.openingComplete = true;
          st.rotY = WHISTLE_SETTLED_ROT_Y;
          st.targetRotY = WHISTLE_SETTLED_ROT_Y;
          st.rotX = WHISTLE_SETTLED_ROT_X;
          st.targetRotX = WHISTLE_SETTLED_ROT_X;
        }

        // Inertial coasting after drag release
        if (!st.isDragging) {
          st.targetRotY += st.velY;
          st.targetRotX = Math.max(-0.65, Math.min(0.65, st.targetRotX + st.velX));
          st.velY *= Math.pow(0.88, dt * 60);
          st.velX *= Math.pow(0.88, dt * 60);
          if (Math.abs(st.velY) < 0.0002) st.velY = 0;
          if (Math.abs(st.velX) < 0.0002) st.velX = 0;
        }

        // Gentle, controlled continuous visual life without dizzying spinning
        if (!reducedMotion && !isSoftwareGl) {
          const tSec = now * 0.001;
          ambientWaveY = Math.sin(tSec * 0.65) * 0.24;
          ambientFloatY = Math.sin(tSec * 1.15) * 0.035;
        }

        const desiredY = st.targetRotY + st.hoverOffsetY + st.scrollOffsetY + ambientWaveY;
        const desiredX = st.targetRotX + st.hoverOffsetX + st.scrollOffsetX;
        const dampLambda = isSoftwareGl ? 14 : 6.5;
        st.rotY = THREE.MathUtils.damp(st.rotY, desiredY, dampLambda, dt);
        st.rotX = THREE.MathUtils.damp(st.rotX, desiredX, dampLambda, dt);
      }

      st.kickScale = THREE.MathUtils.damp(st.kickScale, 1, 8, dt);
      st.kickRotZ = THREE.MathUtils.damp(st.kickRotZ, 0, 8, dt);

      whistlePivot.rotation.y = st.rotY;
      whistlePivot.rotation.x = st.rotX;
      whistlePivot.rotation.z = rotZVal;
      whistlePivot.position.y = st.scrollFloatY + ambientFloatY;
      whistlePivot.scale.setScalar(scaleVal * st.kickScale);

      // Subtle dynamic lighting shimmer as angle moves
      keyLight.position.x = 5.4 + Math.sin(st.rotY) * 0.65;

      renderer?.render(scene, camera);

      const needsContinuous =
        !reducedMotion && !isSoftwareGl && !lowPerf;
      const hasPendingMotion =
        !st.openingComplete ||
        st.isDragging ||
        Math.abs(st.velY) > 0.0002 ||
        Math.abs(1 - st.kickScale) > 0.002 ||
        Math.abs(st.kickRotZ) > 0.002 ||
        Math.abs(st.targetRotY + st.hoverOffsetY + st.scrollOffsetY - st.rotY) > 0.002 ||
        Math.abs(st.targetRotX + st.hoverOffsetX + st.scrollOffsetX - st.rotX) > 0.002;

      if (needsContinuous || hasPendingMotion) {
        if (isSoftwareGl) {
          afterDrawSoftware(animate);
        } else {
          frameId = window.requestAnimationFrame(animate);
        }
      } else {
        isLoopRunning = false;
      }
    };

    const scheduleRender = () => {
      if (isDisposed || !stateRef.current.isVisible) return;
      if (!isLoopRunning) {
        isLoopRunning = true;
        lastFrameTime = performance.now();
        frameId = window.requestAnimationFrame(animate);
      }
    };
    scheduleRenderRef.current = scheduleRender;

    const onVisibilityChange = () => {
      if (!document.hidden && stateRef.current.isVisible) {
        scheduleRender();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const handleResize = () => {
      if (!container || !renderer || isDisposed) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 320;
      updateCameraFraming(w, h);
      renderer.setSize(w, h);
      scheduleRender();
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize);
      ro.observe(container);
    } else {
      window.addEventListener('resize', handleResize);
    }

    return () => {
      isDisposed = true;
      scheduleRenderRef.current = null;
      delete (wrapper as HTMLDivElement & { __setWhistlePose?: unknown }).__setWhistlePose;
      if (confettiStateRef.current.rafId) {
        window.cancelAnimationFrame(confettiStateRef.current.rafId);
        confettiStateRef.current.running = false;
      }
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      io?.disconnect();
      ro?.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      if (activeModelObj) disposeObjectTree(activeModelObj);
      extraDisposables.forEach((d) => d.dispose());
      envTarget?.dispose();
      pmremGenerator?.dispose();
      renderer?.dispose();
    };
  }, []);

  const ariaLabel =
    lang === 'mr'
      ? 'बविआ ३डी पिवळी शिट्टी चिन्ह — क्लिक करा किंवा फिरवून पहा'
      : lang === 'hi'
      ? 'बविआ 3D पीली सीटी चिन्ह — क्लिक करें या घुमाकर देखें'
      : 'BVA Yellow 3D Whistle Emblem — Click for celebration pop or drag to inspect';

  return (
    <div
      ref={wrapperRef}
      data-testid="bva-whistle-3d"
      data-model-source={modelSource}
      data-celebrating={activeBurstCount > 0 ? 'true' : 'false'}
      data-burst-count={activeBurstCount}
      className={`relative mx-auto flex items-center justify-center select-none overflow-visible ${SIZE_CLASSES[variant]} ${className}`}
      aria-label={ariaLabel}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerCelebration();
        }
      }}
    >
      {/* Real-Time 2D Canvas Party-Popper Physics Overlay */}
      <canvas
        ref={confettiCanvasRef}
        data-testid="whistle-party-popper-canvas"
        aria-hidden="true"
        className="pointer-events-none absolute -inset-24 sm:-inset-28 w-[calc(100%+12rem)] h-[calc(100%+12rem)] sm:w-[calc(100%+14rem)] sm:h-[calc(100%+14rem)] z-30"
      />

      {webglReady ? (
        <div
          ref={mountRef}
          className="w-full h-full flex items-center justify-center overflow-visible"
          title={ariaLabel}
        />
      ) : (
        <button
          type="button"
          onClick={triggerCelebration}
          className="flex items-center justify-center p-4 cursor-pointer rounded-3xl focus-visible:outline-2 focus-visible:outline-[#073997]"
          aria-label={ariaLabel}
        >
          <img
            src="/bva_whistle_3d_preview.png"
            onError={(e) => {
              e.currentTarget.src = '/bva_logo.png';
            }}
            alt="Bahujan Vikas Aaghadi Yellow 3D Whistle Emblem"
            className="w-56 h-56 sm:w-72 sm:h-72 object-contain drop-shadow-xl rounded-2xl"
          />
        </button>
      )}
    </div>
  );
};
