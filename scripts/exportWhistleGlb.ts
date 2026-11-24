import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildBvaWhistleModel } from '../src/components/three/bvaWhistleGeometry';

/**
 * Minimal Node.js FileReader polyfill for Three.js GLTFExporter binary (.glb) export.
 */
if (typeof (globalThis as Record<string, unknown>).FileReader === 'undefined') {
  class NodeFileReader {
    result: ArrayBuffer | string | null = null;
    onloadend: (() => void) | null = null;
    onerror: ((err: unknown) => void) | null = null;

    readAsArrayBuffer(blob: Blob) {
      blob
        .arrayBuffer()
        .then((ab) => {
          this.result = ab;
          this.onloadend?.();
        })
        .catch((err) => {
          this.onerror?.(err);
        });
    }

    readAsDataURL(blob: Blob) {
      blob
        .arrayBuffer()
        .then((ab) => {
          const b64 = Buffer.from(ab).toString('base64');
          this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
          this.onloadend?.();
        })
        .catch((err) => {
          this.onerror?.(err);
        });
    }
  }
  (globalThis as Record<string, unknown>).FileReader = NodeFileReader;
}

async function main() {
  const { root, metadata } = buildBvaWhistleModel();
  const scene = new THREE.Scene();
  scene.name = 'BVA_Whistle_GLB_Scene';
  scene.add(root);

  const exporter = new GLTFExporter();
  const result = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      scene,
      (output) => {
        if (output instanceof ArrayBuffer) {
          resolve(output);
        } else {
          reject(new Error('Expected binary ArrayBuffer from GLTFExporter'));
        }
      },
      (err) => reject(err),
      { binary: true, onlyVisible: true }
    );
  });

  const outDir = path.join(process.cwd(), 'public', 'models');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'bva_whistle.glb');
  const buf = Buffer.from(result);
  fs.writeFileSync(outPath, buf);

  // Verify binary glTF 2.0 header ("glTF" = 0x46546C67, version = 2)
  const magic = buf.subarray(0, 4).toString('ascii');
  const version = buf.readUInt32LE(4);
  const byteLength = buf.readUInt32LE(8);

  if (magic !== 'glTF' || version !== 2 || byteLength !== buf.length) {
    throw new Error(`Invalid GLB header: magic=${magic} version=${version} len=${byteLength}/${buf.length}`);
  }

  console.log(
    JSON.stringify(
      {
        status: 'OK',
        outputPath: 'public/models/bva_whistle.glb',
        bytes: buf.length,
        kb: Number((buf.length / 1024).toFixed(1)),
        gltfVersion: version,
        metadata
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('Failed to export BVA Whistle GLB:', err);
  process.exit(1);
});
