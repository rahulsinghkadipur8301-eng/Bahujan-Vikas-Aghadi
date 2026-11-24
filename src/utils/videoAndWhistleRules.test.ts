import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { BVA_PUBLISHED_VIDEOS } from '../data/dossier/bvaVideos';
import {
  getYouTubeFallbackThumbnail,
  selectVideoTransition,
  shouldAllowMutedAutoplay,
  validateBvaVideoCatalog
} from './videoGalleryRules';
import {
  buildBvaWhistleModel,
  computeWhistleCameraDistance,
  evaluateWhistleOpeningPose,
  WHISTLE_OPENING_DURATION_MS
} from '../components/three/bvaWhistleGeometry';
import {
  detectActiveHomeSection,
  getHomeSectionIdForRoute,
  segmentDevanagariGraphemes
} from './scrollSpyRules';
import { WORK_CATEGORIES } from '../data/dossier/workDossier';

test('BVA_PUBLISHED_VIDEOS passes catalog validation with 6 unique verified @bvaupdates IDs', () => {
  assert.equal(BVA_PUBLISHED_VIDEOS.length, 6);
  const res = validateBvaVideoCatalog(BVA_PUBLISHED_VIDEOS);
  assert.equal(res.valid, true, `Expected valid catalog, got errors: ${res.errors.join('; ')}`);

  const sportsVideo = BVA_PUBLISHED_VIDEOS.find((v) => v.order === 5);
  assert.equal(sportsVideo?.youtubeId, 'Wx0lseyWZVs');
  assert.equal(sportsVideo?.duration, '0:37');

  assert.equal(
    getYouTubeFallbackThumbnail('Wx0lseyWZVs'),
    'https://i.ytimg.com/vi/Wx0lseyWZVs/hqdefault.jpg'
  );
});

test('shouldAllowMutedAutoplay enforces viewport, tab visibility, reduced-motion, saveData, and manual pause', () => {
  assert.equal(
    shouldAllowMutedAutoplay({
      isInViewport: true,
      isTabVisible: true,
      prefersReducedMotion: false,
      saveData: false,
      userManuallyPaused: false
    }),
    true
  );

  assert.equal(
    shouldAllowMutedAutoplay({
      isInViewport: false,
      isTabVisible: true,
      prefersReducedMotion: false,
      saveData: false,
      userManuallyPaused: false
    }),
    false
  );

  assert.equal(
    shouldAllowMutedAutoplay({
      isInViewport: true,
      isTabVisible: false,
      prefersReducedMotion: false,
      saveData: false,
      userManuallyPaused: false
    }),
    false
  );

  assert.equal(
    shouldAllowMutedAutoplay({
      isInViewport: true,
      isTabVisible: true,
      prefersReducedMotion: true,
      saveData: false,
      userManuallyPaused: false
    }),
    false
  );

  assert.equal(
    shouldAllowMutedAutoplay({
      isInViewport: true,
      isTabVisible: true,
      prefersReducedMotion: false,
      saveData: true,
      userManuallyPaused: false
    }),
    false
  );

  assert.equal(
    shouldAllowMutedAutoplay({
      isInViewport: true,
      isTabVisible: true,
      prefersReducedMotion: false,
      saveData: false,
      userManuallyPaused: true
    }),
    false
  );
});

test('selectVideoTransition switches single active video and always resets to muted', () => {
  const initial = {
    activeVideoId: 'bva-vid-01-water',
    isMuted: false,
    userManuallyPaused: true,
    embedError: true
  };
  const next = selectVideoTransition(initial, 'bva-vid-05-sports');
  assert.equal(next.activeVideoId, 'bva-vid-05-sports');
  assert.equal(next.isMuted, true);
  assert.equal(next.userManuallyPaused, false);
  assert.equal(next.embedError, false);
});

test('buildBvaWhistleModel builds Dark Yellow (#D4A000) + Fine-Line Dark Blue (#0A1B42) globe-free 3D geometry and valid GLB on disk', () => {
  const { root, metadata } = buildBvaWhistleModel();
  assert.ok(metadata.meshCount >= 22, `Expected multi-part assembly with fine blue borders, got ${metadata.meshCount}`);
  assert.ok(metadata.triangleCount >= 5000, `Expected detailed geometry, got ${metadata.triangleCount}`);
  assert.equal(metadata.hasFrontGlobe, false, 'Front globe must be removed');
  assert.equal(metadata.hasBackGlobe, false, 'Back globe must be removed');
  assert.equal(metadata.hasBlueFineBorder, true, 'Fine-line dark blue 3D border must exist');
  assert.equal(metadata.bodyColorHex, '#D4A000');
  assert.equal(metadata.borderColorHex, '#0A1B42');
  assert.ok(metadata.boundingBoxSize.z >= 0.8, 'Whistle must have genuine physical 3D thickness');

  // Verify Dark Yellow (#D4A000) body & crisp Dark Blue (#0A1B42) fine-line borders
  const mainBody = root.getObjectByName('Whistle_MainDarkYellowBody') as THREE.Mesh | undefined;
  assert.ok(mainBody, 'Whistle_MainDarkYellowBody must exist');
  const mat = mainBody!.material as THREE.MeshPhysicalMaterial;
  assert.equal(mat.color.getHexString().toLowerCase(), 'd4a000', 'Body color must be Dark Yellow #D4A000');

  const frontBlue = root.getObjectByName('Whistle_FrontBlueOutline') as THREE.Mesh | undefined;
  const backBlue = root.getObjectByName('Whistle_BackBlueOutline') as THREE.Mesh | undefined;
  assert.ok(frontBlue, 'Whistle_FrontBlueOutline must exist');
  assert.ok(backBlue, 'Whistle_BackBlueOutline must exist');
  const blueMat = frontBlue!.material as THREE.MeshPhysicalMaterial;
  assert.equal(blueMat.color.getHexString().toLowerCase(), '0a1b42', 'Fine border must be Dark Blue #0A1B42');

  assert.equal(root.getObjectByName('FrontGlobeMedallion'), undefined, 'Front globe must be absent');
  assert.equal(root.getObjectByName('BackGlobeMedallion'), undefined, 'Back globe must be absent');
  assert.ok(root.getObjectByName('FrontDrumCap'), 'Clean FrontDrumCap must exist');
  assert.ok(root.getObjectByName('BackDrumCap'), 'Clean BackDrumCap must exist');
  assert.ok(root.getObjectByName('Whistle_LanyardFrontBlueLine'), 'Fine-line dark blue lanyard border must exist');

  // Verify exported binary glTF 2.0 .glb exists on disk and has valid header
  const glbPath = path.join(process.cwd(), 'public', 'models', 'bva_whistle.glb');
  assert.equal(fs.existsSync(glbPath), true, 'public/models/bva_whistle.glb must exist');
  const glbBuf = fs.readFileSync(glbPath);
  assert.equal(glbBuf.subarray(0, 4).toString('ascii'), 'glTF');
  assert.equal(glbBuf.readUInt32LE(4), 2);
});

test('computeWhistleCameraDistance & evaluateWhistleOpeningPose prevent clipping and traverse all 6 showcase stages', () => {
  const distSquare = computeWhistleCameraDistance({
    boundingSphereRadius: 2.22,
    fovDeg: 30,
    aspect: 1.0
  });
  const distNarrow = computeWhistleCameraDistance({
    boundingSphereRadius: 2.22,
    fovDeg: 30,
    aspect: 0.7
  });
  assert.ok(distSquare > 8 && distSquare < 15);
  assert.ok(distNarrow > distSquare, 'Narrower viewport must pull camera back to avoid clipping');

  const stages = [
    evaluateWhistleOpeningPose(200).stage,
    evaluateWhistleOpeningPose(1400).stage,
    evaluateWhistleOpeningPose(2800).stage,
    evaluateWhistleOpeningPose(4300).stage,
    evaluateWhistleOpeningPose(5700).stage,
    evaluateWhistleOpeningPose(WHISTLE_OPENING_DURATION_MS + 100).stage
  ];
  assert.deepEqual(stages, [
    'intro-3q',
    'front-face',
    'thickness-profile',
    'back-face',
    'settle',
    'ambient'
  ]);
});

test('All 3 leader dossiers have staged MP4 videos, Work has 2 streamlined pillars with Sports Complex poster, and new verified assets exist', async () => {
  const { PRINCIPAL_LEADERS } = await import('../data/dossier/leadersDossier');
  assert.equal(PRINCIPAL_LEADERS.length, 3);
  for (const leader of PRINCIPAL_LEADERS) {
    assert.ok(leader.dossierVideoSrc, `Missing dossierVideoSrc for ${leader.id}`);
    const diskPath = path.join(process.cwd(), 'public', leader.dossierVideoSrc!.replace(/^\//, ''));
    assert.equal(fs.existsSync(diskPath), true, `Missing leader video on disk: ${diskPath}`);
  }

  // Streamlined 2 Work categories (Culture, Social Welfare, Employment removed)
  assert.equal(WORK_CATEGORIES.length, 2);
  assert.deepEqual(
    WORK_CATEGORIES.map((c) => c.id),
    ['education', 'sports']
  );
  const sports = WORK_CATEGORIES.find((c) => c.id === 'sports')!;
  assert.equal(sports.imageSrc, '/images/verified/international_sports_complex_poster.png');
  assert.equal(
    fs.existsSync(path.join(process.cwd(), 'public', 'images', 'verified', 'international_sports_complex_poster.png')),
    true
  );
  assert.equal(
    fs.existsSync(path.join(process.cwd(), 'public', 'images', 'verified', 'kshitij_dada_podium_full.png')),
    true
  );
  assert.equal(
    fs.existsSync(path.join(process.cwd(), 'public', 'images', 'verified', 'surya_regional_water_supply_project.png')),
    true
  );
  assert.equal(
    fs.existsSync(path.join(process.cwd(), 'public', 'images', 'verified', 'surya_aerial_treatment_plant.png')),
    true
  );
});

test('Navbar scroll-spy resolves active section accurately and segmentDevanagariGraphemes keeps Marathi matras intact', () => {
  assert.equal(getHomeSectionIdForRoute('about'), 'home-about');
  assert.equal(getHomeSectionIdForRoute('explore'), 'home-explore');

  const samples = [
    { route: 'home' as const, top: -900, bottom: -100 },
    { route: 'about' as const, top: -100, bottom: 500 },
    { route: 'leadership' as const, top: 500, bottom: 1600 },
    { route: 'work' as const, top: 1600, bottom: 2400 }
  ];
  assert.equal(detectActiveHomeSection(samples, 220, 40), 'home');
  assert.equal(detectActiveHomeSection(samples, 220, 950), 'about');

  const scrolledToWork = [
    { route: 'home' as const, top: -2500, bottom: -1700 },
    { route: 'about' as const, top: -1700, bottom: -900 },
    { route: 'leadership' as const, top: -900, bottom: 100 },
    { route: 'work' as const, top: 100, bottom: 900 }
  ];
  assert.equal(detectActiveHomeSection(scrolledToWork, 220, 2600), 'work');

  // Verify Devanagari matras stay bonded to base consonants (ले, दा)
  const graphemes = segmentDevanagariGraphemes('आपले दादा!');
  assert.deepEqual(graphemes, ['आ', 'प', 'ले', ' ', 'दा', 'दा', '!']);
});
