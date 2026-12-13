import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildOtaDist, uuidFromHash } from '../scripts/build-ota-bundle.mjs';

test('buildOtaDist generates valid Expo Updates Protocol v1 manifests for android and ios', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ku-ota-test-'));
  try {
    const exportDir = path.join(tmp, 'dist');
    const outDir = path.join(tmp, 'ota-dist');
    fs.mkdirSync(path.join(exportDir, '_expo', 'static', 'js', 'android'), { recursive: true });
    fs.mkdirSync(path.join(exportDir, '_expo', 'static', 'js', 'ios'), { recursive: true });
    fs.mkdirSync(path.join(exportDir, 'assets'), { recursive: true });

    fs.writeFileSync(path.join(exportDir, '_expo/static/js/android/entry.hbc'), 'android-bundle-v1');
    fs.writeFileSync(path.join(exportDir, '_expo/static/js/ios/entry.hbc'), 'ios-bundle-v1');
    fs.writeFileSync(path.join(exportDir, 'assets/bird.png'), Buffer.from([137, 80, 78, 71]));

    fs.writeFileSync(
      path.join(exportDir, 'metadata.json'),
      JSON.stringify({
        version: 0,
        bundler: 'metro',
        fileMetadata: {
          android: {
            bundle: '_expo/static/js/android/entry.hbc',
            assets: [{ path: 'assets/bird.png', ext: 'png' }],
          },
          ios: {
            bundle: '_expo/static/js/ios/entry.hbc',
            assets: [{ path: 'assets/bird.png', ext: 'png' }],
          },
        },
      })
    );

    const summary = buildOtaDist({
      exportDir,
      outDir,
      runtimeVersion: '1.0.0',
      publicBase: 'https://sakeda-hub.github.io/ku-portal-mobile/ota',
      commitSha: 'abcdef1234567890',
    });

    assert.equal(summary.runtimeVersion, '1.0.0');
    assert.ok(summary.platforms.android);
    assert.ok(summary.platforms.ios);

    const androidManifest = JSON.parse(
      fs.readFileSync(path.join(outDir, 'ota/android/1.0.0/manifest.json'), 'utf8')
    );
    assert.match(androidManifest.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.equal(androidManifest.runtimeVersion, '1.0.0');
    assert.equal(androidManifest.launchAsset.contentType, 'application/javascript');
    assert.ok(androidManifest.launchAsset.hash.length > 20);
    assert.match(androidManifest.launchAsset.url, /^https:\/\/sakeda-hub\.github\.io\/ku-portal-mobile\/ota\/bundles\/android-/);
    assert.equal(androidManifest.assets.length, 1);
    assert.equal(androidManifest.assets[0].contentType, 'image/png');
    assert.equal(androidManifest.assets[0].fileExtension, '.png');

    assert.notEqual(
      uuidFromHash('11111111111111111111111111111111'),
      uuidFromHash('22222222222222222222222222222222')
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
