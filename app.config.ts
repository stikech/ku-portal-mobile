import type { ConfigContext, ExpoConfig } from 'expo/config';

const DEFAULT_API_BASE = process.env.KU_API_BASE || 'https://ku-portal.alwaysdata.net';
const OTA_MANIFEST_URL = process.env.KU_OTA_URL || `${DEFAULT_API_BASE.replace(/\/+$/, '')}/api/mobile/ota`;
const RUNTIME_VERSION = process.env.KU_RUNTIME_VERSION || '1.0.0';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'KU Portal',
  slug: 'ku-portal-mobile',
  scheme: 'kuportal',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#05a4ba',
  },
  runtimeVersion: RUNTIME_VERSION,
  updates: {
    enabled: true,
    url: OTA_MANIFEST_URL,
    checkAutomatically: 'ON_LOAD',
    fallbackToCacheTimeout: 3000,
    requestHeaders: {
      'expo-channel-name': 'production',
    },
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'kz.ku.portal.mobile',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'kz.ku.portal.mobile',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#05a4ba',
    },
    permissions: ['INTERNET', 'ACCESS_NETWORK_STATE'],
  },
  web: {
    favicon: './assets/favicon.png',
  },
  extra: {
    defaultApiBase: DEFAULT_API_BASE,
    otaManifestUrl: OTA_MANIFEST_URL,
    otaPagesBase: process.env.KU_OTA_PAGES_BASE || 'https://stikech.github.io/ku-portal-mobile/ota',
    runtimeVersion: RUNTIME_VERSION,
  },
});
