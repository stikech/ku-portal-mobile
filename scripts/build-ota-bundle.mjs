#!/usr/bin/env node
/**
 * Builds self-hosted Expo Updates Protocol v1 manifests + static assets
 * from `expo export` output for GitHub Pages hosting.
 *
 * Flow:
 *   git push -> GitHub Actions -> node scripts/build-ota-bundle.mjs
 *   -> deploys ota-dist/ to GitHub Pages
 *   -> ku-portal /api/mobile/ota serves the manifest with Expo v1 headers
 *   -> installed Android/iOS apps silently download & apply new UI without reinstalling APK!
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(process.cwd());
const EXPORT_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'ota-dist');
const RUNTIME_VERSION = process.env.KU_RUNTIME_VERSION || '1.0.0';
const PUBLIC_BASE = (
  process.env.KU_OTA_PAGES_BASE || 'https://stikech.github.io/ku-portal-mobile/ota'
).replace(/\/+$/, '');
const COMMIT_SHA = process.env.GITHUB_SHA || 'local';
const SKIP_EXPORT = process.env.SKIP_EXPO_EXPORT === '1';

const MIME_MAP = {
  js: 'application/javascript',
  hbc: 'application/javascript',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  ttf: 'font/ttf',
  otf: 'font/otf',
  woff2: 'font/woff2',
  json: 'application/json',
};

function sha256Base64Url(buf) {
  return crypto.createHash('sha256').update(buf).digest('base64url');
}

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function uuidFromHash(hexHash) {
  const h = hexHash.slice(0, 32).padEnd(32, '0');
  const bytes = Buffer.from(h, 'hex');
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const s = bytes.toString('hex');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`;
}

function copyAsset(absSource, relTarget) {
  const dest = path.join(OUT_DIR, 'ota', relTarget);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(absSource, dest);
}

export function buildOtaDist({
  exportDir = EXPORT_DIR,
  outDir = OUT_DIR,
  runtimeVersion = RUNTIME_VERSION,
  publicBase = PUBLIC_BASE,
  commitSha = COMMIT_SHA,
} = {}) {
  const metaPath = path.join(exportDir, 'metadata.json');
  if (!fs.existsSync(metaPath)) {
    throw new Error(`metadata.json not found in ${exportDir}. Run expo export first.`);
  }
  const metadata = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'ota'), { recursive: true });

  const createdAt = new Date().toISOString();
  const summary = {
    runtimeVersion,
    commitSha,
    createdAt,
    platforms: {},
  };

  for (const platform of ['android', 'ios']) {
    const pMeta = metadata.fileMetadata?.[platform];
    if (!pMeta || !pMeta.bundle) continue;

    const bundleAbs = path.join(exportDir, pMeta.bundle);
    const bundleBuf = fs.readFileSync(bundleAbs);
    const bundleHash = sha256Base64Url(bundleBuf);
    const bundleKey = sha256Hex(bundleBuf);
    const bundleExt = path.extname(pMeta.bundle).replace(/^\./, '') || 'js';
    const bundleRel = `bundles/${platform}-${bundleKey.slice(0, 16)}.${bundleExt}`;
    const destBundle = path.join(outDir, 'ota', bundleRel);
    fs.mkdirSync(path.dirname(destBundle), { recursive: true });
    fs.writeFileSync(destBundle, bundleBuf);

    const assets = (pMeta.assets || []).map((a) => {
      const aAbs = path.join(exportDir, a.path);
      const aBuf = fs.readFileSync(aAbs);
      const aHash = sha256Base64Url(aBuf);
      const aKey = sha256Hex(aBuf);
      const ext = String(a.ext || path.extname(a.path).replace(/^\./, '') || 'bin').toLowerCase();
      const rel = `assets/${aKey}.${ext}`;
      const destAsset = path.join(outDir, 'ota', rel);
      fs.mkdirSync(path.dirname(destAsset), { recursive: true });
      fs.writeFileSync(destAsset, aBuf);
      return {
        hash: aHash,
        key: aKey,
        contentType: MIME_MAP[ext] || 'application/octet-stream',
        fileExtension: `.${ext}`,
        url: `${publicBase}/${rel}`,
      };
    });

    const manifest = {
      id: uuidFromHash(sha256Hex(Buffer.from(`${platform}:${runtimeVersion}:${bundleKey}:${commitSha}`))),
      createdAt,
      runtimeVersion,
      launchAsset: {
        hash: bundleHash,
        key: bundleKey,
        contentType: 'application/javascript',
        url: `${publicBase}/${bundleRel}`,
      },
      assets,
      metadata: {
        commit: commitSha,
        platform,
      },
      extra: {
        expoClient: {
          name: 'KU Portal',
          slug: 'ku-portal-mobile',
          version: runtimeVersion,
          runtimeVersion,
        },
      },
    };

    const manifestDir = path.join(outDir, 'ota', platform, runtimeVersion);
    fs.mkdirSync(manifestDir, { recursive: true });
    fs.writeFileSync(path.join(manifestDir, 'manifest.json'), JSON.stringify(manifest, null, 2));

    summary.platforms[platform] = {
      id: manifest.id,
      bundleUrl: manifest.launchAsset.url,
      assetsCount: assets.length,
    };
  }

  fs.writeFileSync(path.join(outDir, 'ota', 'latest.json'), JSON.stringify(summary, null, 2));
  fs.writeFileSync(
    path.join(outDir, 'index.html'),
    `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>KU Portal Mobile OTA</title></head><body style="font-family:system-ui;max-width:640px;margin:40px auto;padding:0 16px"><h1>KU Portal Mobile — OTA Channel</h1><p>Runtime: <b>${runtimeVersion}</b> · Commit: <code>${commitSha.slice(0, 7)}</code></p><p>Updated: ${createdAt}</p><pre>${JSON.stringify(summary, null, 2)}</pre></body></html>`
  );
  return summary;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!SKIP_EXPORT) {
    execSync('npx expo export --platform android --platform ios --output-dir dist', {
      cwd: ROOT,
      stdio: 'inherit',
    });
  }
  const summary = buildOtaDist();
  console.log('[OTA] Built Expo Updates v1 manifests:', JSON.stringify(summary, null, 2));
}
