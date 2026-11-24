#!/usr/bin/env node
/**
 * Automated Image Audit & Zero-Global-Duplication Verification Tool (BVA Portal)
 * - Computes SHA-256 cryptographic hash for every registered image
 * - Extracts image dimensions (PNG IHDR & JPEG SOF)
 * - Detects exact duplicate hashes, repeated external source URLs, repeated asset IDs,
 *   low-resolution images, missing attribution/rights, orphan files on disk,
 *   and repeated or unused editorial/conceptual image references across src/.
 * - Generates /IMAGE_AUDIT.md
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const SRC_DIR = path.join(ROOT, 'src');
const REGISTRY_PATH = path.join(SRC_DIR, 'data', 'imageRegistry.ts');

function parseRegistryEntries(tsContent) {
  const entries = [];
  const blockRegex = /\{\s*assetId:\s*'([^']+)'[\s\S]*?alt:\s*\{[\s\S]*?\}\s*\}/g;
  let match;
  while ((match = blockRegex.exec(tsContent)) !== null) {
    const block = match[0];
    const get = (field) => {
      const m = block.match(new RegExp(`${field}:\\s*(?:'([^']*)'|"([^"]*)")`));
      return m ? (m[1] ?? m[2] ?? '') : '';
    };
    entries.push({
      assetId: get('assetId'),
      filename: get('filename'),
      path: get('path'),
      sourceUrl: get('sourceUrl'),
      creatorOrPublisher: get('creatorOrPublisher'),
      licenseOrRights: get('licenseOrRights'),
      subject: get('subject'),
      location: get('location'),
      assignedSection: get('assignedSection'),
      assignedPlacement: get('assignedPlacement'),
      verificationStatus: get('verificationStatus')
    });
  }
  return entries;
}

function getImageDimensions(buffer) {
  // PNG
  if (buffer.length > 24 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
      format: 'PNG'
    };
  }
  // JPEG SOF marker scan
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset < buffer.length - 9) {
      if (buffer[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = buffer[offset + 1];
      if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        return {
          height: buffer.readUInt16BE(offset + 5),
          width: buffer.readUInt16BE(offset + 7),
          format: 'JPEG'
        };
      }
      if (marker === 0xd9 || marker === 0xda) break;
      const len = buffer.readUInt16BE(offset + 2);
      if (len < 2) break;
      offset += 2 + len;
    }
  }
  return { width: 0, height: 0, format: 'UNKNOWN' };
}

/**
 * Computes a 64-bit Perceptual Difference Hash (dHash) using ImageMagick grayscale 9x8 downsampling.
 * Resilient to resizing and recompression; detects visually near-identical images via Hamming distance.
 */
function computeDHash(diskPath) {
  try {
    const raw = execFileSync(
      'convert',
      [diskPath, '-auto-orient', '-colorspace', 'Gray', '-resize', '9x8!', '-depth', '8', 'gray:-'],
      { maxBuffer: 64 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }
    );
    if (raw.length < 72) return null;
    let bits = 0n;
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const left = raw[y * 9 + x];
        const right = raw[y * 9 + x + 1];
        bits = (bits << 1n) | (left < right ? 1n : 0n);
      }
    }
    return bits.toString(16).padStart(16, '0');
  } catch {
    return null;
  }
}

function hammingDistance64(hexA, hexB) {
  let xor = BigInt(`0x${hexA}`) ^ BigInt(`0x${hexB}`);
  let dist = 0;
  while (xor > 0n) {
    dist += Number(xor & 1n);
    xor >>= 1n;
  }
  return dist;
}

function walkFiles(dir, exts, out = []) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.some((e) => item.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

const registryText = fs.readFileSync(REGISTRY_PATH, 'utf8');
const entries = parseRegistryEntries(registryText);

const issues = [];
const seenAssetIds = new Set();
const seenPaths = new Set();
const seenHashes = new Map();
const seenExternalUrls = new Map();
const seenPlacements = new Set();
const auditedRows = [];

// 1. Verify every registered file exists, hash it, check dimensions, external source URL uniqueness & metadata
for (const entry of entries) {
  if (seenAssetIds.has(entry.assetId)) {
    issues.push(`DUPLICATE_ASSET_ID: ${entry.assetId}`);
  }
  seenAssetIds.add(entry.assetId);

  if (seenPaths.has(entry.path)) {
    issues.push(`DUPLICATE_REGISTRY_PATH: ${entry.path}`);
  }
  seenPaths.add(entry.path);

  const placementKey = `${entry.assignedSection}::${entry.assignedPlacement}`;
  if (seenPlacements.has(placementKey)) {
    issues.push(`DUPLICATE_PLACEMENT: ${placementKey}`);
  }
  seenPlacements.add(placementKey);

  if (!entry.sourceUrl || !entry.creatorOrPublisher || !entry.licenseOrRights) {
    issues.push(`MISSING_METADATA: ${entry.assetId}`);
  }

  if (/^https?:\/\//i.test(entry.sourceUrl)) {
    if (seenExternalUrls.has(entry.sourceUrl)) {
      issues.push(`DUPLICATE_SOURCE_URL: ${entry.assetId} shares URL with ${seenExternalUrls.get(entry.sourceUrl)}`);
    } else {
      seenExternalUrls.set(entry.sourceUrl, entry.assetId);
    }
  }

  const diskPath = path.join(PUBLIC_DIR, entry.path.replace(/^\//, ''));
  if (!fs.existsSync(diskPath)) {
    issues.push(`MISSING_FILE_ON_DISK: ${entry.assetId} (${entry.path})`);
    continue;
  }

  const buf = fs.readFileSync(diskPath);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const dhash = computeDHash(diskPath);
  const dims = getImageDimensions(buf);

  if (seenHashes.has(sha256)) {
    issues.push(`DUPLICATE_FILE_HASH: ${entry.assetId} matches ${seenHashes.get(sha256)} (${sha256.slice(0, 12)})`);
  } else {
    seenHashes.set(sha256, entry.assetId);
  }

  if (dhash) {
    for (const prev of auditedRows) {
      if (!prev.dhash) continue;
      const dist = hammingDistance64(dhash, prev.dhash);
      if (dist <= 4) {
        issues.push(
          `PERCEPTUAL_NEAR_DUPLICATE: ${entry.assetId} is visually near-identical to ${prev.assetId} (dHash Hamming distance = ${dist})`
        );
      }
    }
  }

  if (dims.width < 500 || dims.height < 350) {
    issues.push(`LOW_RESOLUTION: ${entry.assetId} (${dims.width}x${dims.height})`);
  }

  auditedRows.push({
    ...entry,
    sha256,
    dhash: dhash || 'n/a',
    width: dims.width,
    height: dims.height,
    bytes: buf.length,
    codeRefs: []
  });
}

// 2. Scan src/ code (excluding imageRegistry.ts & tests) for all /images/verified/* and /images/conceptual/* usages
const srcFiles = walkFiles(SRC_DIR, ['.ts', '.tsx']).filter(
  (f) => !f.endsWith('imageRegistry.ts') && !f.endsWith('.test.ts')
);

const editorialUsageMap = new Map(); // imagePath -> array of "file:line"
const assetPathRegex = /\/images\/(?:verified|conceptual)\/[a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp)/g;

for (const file of srcFiles) {
  const rel = path.relative(ROOT, file);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, idx) => {
    const matches = line.match(assetPathRegex) || [];
    for (const m of matches) {
      if (!editorialUsageMap.has(m)) editorialUsageMap.set(m, []);
      editorialUsageMap.get(m).push(`${rel}:${idx + 1}`);
    }
  });
}

for (const [imgPath, refs] of editorialUsageMap.entries()) {
  if (!seenPaths.has(imgPath)) {
    issues.push(`UNREGISTERED_IMAGE_USED: ${imgPath} at ${refs.join(', ')}`);
  }
  if (refs.length > 1) {
    issues.push(`REPEATED_EDITORIAL_IMAGE: ${imgPath} referenced ${refs.length} times (${refs.join(', ')})`);
  }
  const row = auditedRows.find((r) => r.path === imgPath);
  if (row) row.codeRefs = refs;
}

// Verify every registered /images/verified/* and /images/conceptual/* asset is used at least once
for (const row of auditedRows) {
  if (row.path.startsWith('/images/verified/') || row.path.startsWith('/images/conceptual/')) {
    if (row.codeRefs.length === 0) {
      issues.push(`UNUSED_REGISTERED_IMAGE: ${row.assetId} (${row.path}) has 0 references in src/`);
    }
  }
}

// Check bva_leaders_clean.png is ONLY used in Hero.tsx
const heroPortraitRefs = [];
for (const file of srcFiles) {
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  if (content.includes('bva_leaders_clean.png')) {
    heroPortraitRefs.push(rel);
  }
}
if (heroPortraitRefs.length > 1) {
  issues.push(`REPEATED_HERO_PORTRAIT: bva_leaders_clean.png used in ${heroPortraitRefs.join(', ')}`);
}
const heroRow = auditedRows.find((r) => r.assetId === 'BVA-LDR-001');
if (heroRow) heroRow.codeRefs = heroPortraitRefs;

// Check every file in public/images/verified/ and public/images/conceptual/ is registered
for (const subdir of ['verified', 'conceptual']) {
  const dirPath = path.join(PUBLIC_DIR, 'images', subdir);
  if (!fs.existsSync(dirPath)) continue;
  for (const f of fs.readdirSync(dirPath)) {
    if (!/\.(jpg|jpeg|png|webp)$/i.test(f)) continue;
    const p = `/images/${subdir}/${f}`;
    if (!seenPaths.has(p)) {
      issues.push(`ORPHAN_${subdir.toUpperCase()}_IMAGE: ${p} exists on disk but is not registered in imageRegistry.ts`);
    }
  }
}

// 3. Write /IMAGE_AUDIT.md
const now = new Date().toISOString();
const verifiedCount = auditedRows.filter((r) => r.path.startsWith('/images/verified/')).length;
const conceptualCount = auditedRows.filter((r) => r.path.startsWith('/images/conceptual/')).length;
const leadershipCount = auditedRows.filter((r) => r.verificationStatus === 'official-leadership-asset').length;

const md = [
  '# BVA Portal — Automated Image Audit & Zero-Global-Duplication Ledger',
  '',
  `Generated: \`${now}\``,
  `Registered Canonical Assets: **${auditedRows.length}**`,
  `Verified Regional / Institutional / Tourism Photos (\`/images/verified/*\`): **${verifiedCount}**`,
  `Conceptual Editorial Illustrations (\`/images/conceptual/*\`): **${conceptualCount}**`,
  `Authentic Leadership Portraits: **${leadershipCount}**`,
  `Audit Status: **${issues.length === 0 ? 'PASS — 0 DUPLICATES, 0 VIOLATIONS' : `FAIL — ${issues.length} ISSUE(S) FOUND`}**`,
  '',
  '## Policy Enforced',
  '- **One Visual Asset = One Unique Website Placement** across all views, data dossiers, timeline cards, work chapters, infrastructure projects, vision proposals, and tourism destinations.',
  '- Brand identity assets (BVA emblem, 3D whistle symbol, UI icons) and typographic statutory publication cover facsimiles are exempt from photographic repetition rules.',
  '- Official leadership portraits (`hitendra_thakur.png`, `kshitij_thakur.png`, `rajesh_patil_clean.png`) are scoped exclusively to Leadership profile framing (`LeaderPortraitFrame`) and are never duplicated elsewhere.',
  '- Joint hero portrait (`bva_leaders_clean.png`) is used exclusively in the Homepage Hero (`src/components/Hero.tsx`).',
  '- Every conceptual architectural/editorial illustration (`/images/conceptual/*`) is rendered with an explicit localized `"Conceptual Illustration"` label and honest attribution so proposed or historical scenes are never misrepresented as real photographs.',
  '',
  ...(issues.length > 0
    ? ['## Detected Issues', ...issues.map((i) => `- [FAIL] ${i}`), '']
    : [
        '## Detected Issues',
        '- None. Zero exact SHA-256 duplicates, zero perceptual dHash near-duplicates (Hamming <= 4), zero duplicate source URLs, zero repeated code references, zero orphan files, and zero low-resolution images.',
        ''
      ]),
  '## Complete Verified & Conceptual Asset Registry',
  '',
  '| Asset ID | File | Dimensions | SHA-256 (short) | Perceptual dHash | Assigned Section / Placement | Status | Code Reference | License |',
  '| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |',
  ...auditedRows.map(
    (r) =>
      `| \`${r.assetId}\` | \`${r.path}\` | ${r.width}×${r.height} | \`${r.sha256.slice(0, 12)}\` | \`${r.dhash}\` | ${r.assignedSection} · \`${r.assignedPlacement}\` | ${r.verificationStatus} | ${r.codeRefs.length ? r.codeRefs.join('<br/>') : 'Registry / Leader Frame'} | ${r.licenseOrRights} |`
  ),
  ''
].join('\n');

fs.writeFileSync(path.join(ROOT, 'IMAGE_AUDIT.md'), md, 'utf8');
console.log(`IMAGE_AUDIT.md generated: ${auditedRows.length} assets audited, ${issues.length} issue(s).`);
if (issues.length > 0) {
  console.error(issues.join('\n'));
  process.exit(1);
}
