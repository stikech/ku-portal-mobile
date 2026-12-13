import * as Updates from 'expo-updates';
import Constants from 'expo-constants';
import { AppState, type AppStateStatus, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MobileRemoteConfig } from '../types/api';
import { getApiBase } from '../api/client';

const KEY_REMOTE_CONFIG = 'ku_mobile_remote_config_v1';

export interface OtaStatus {
  supported: boolean;
  channel: string;
  runtimeVersion: string;
  updateId: string | null;
  createdAt: string | null;
  isEmbeddedLaunch: boolean;
  checking: boolean;
  downloading: boolean;
  lastCheckedAt: number | null;
  lastResult: 'idle' | 'up-to-date' | 'updated' | 'error';
  lastError: string | null;
}

export function getInitialOtaStatus(): OtaStatus {
  const supported = !__DEV__ && Platform.OS !== 'web' && Updates.isEnabled;
  return {
    supported,
    channel: Updates.channel || 'production',
    runtimeVersion:
      Updates.runtimeVersion || (Constants.expoConfig?.extra?.runtimeVersion as string) || '1.0.0',
    updateId: Updates.updateId || null,
    createdAt: Updates.createdAt ? Updates.createdAt.toISOString() : null,
    isEmbeddedLaunch: Updates.isEmbeddedLaunch ?? true,
    checking: false,
    downloading: false,
    lastCheckedAt: null,
    lastResult: 'idle',
    lastError: null,
  };
}

/**
 * Checks the self-hosted Expo Updates v1 manifest endpoint (/api/mobile/ota -> GitHub Pages bundle).
 * When a new bundle was pushed to the repository, silently downloads it and reloads the app automatically
 * so new buttons/screens appear without reinstalling the APK/IPA.
 */
export async function checkAndApplyOtaUpdate(options: { autoReload?: boolean } = {}): Promise<{
  updated: boolean;
  reason: 'updated' | 'up-to-date' | 'unsupported' | 'error';
  error?: string;
}> {
  if (__DEV__ || Platform.OS === 'web' || !Updates.isEnabled) {
    return { updated: false, reason: 'unsupported' };
  }
  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) {
      return { updated: false, reason: 'up-to-date' };
    }
    const fetched = await Updates.fetchUpdateAsync();
    if (fetched.isNew) {
      if (options.autoReload !== false) {
        await Updates.reloadAsync();
      }
      return { updated: true, reason: 'updated' };
    }
    return { updated: false, reason: 'up-to-date' };
  } catch (err: any) {
    return {
      updated: false,
      reason: 'error',
      error: err?.message || 'Не удалось проверить OTA-обновление',
    };
  }
}

/**
 * Subscribes to foreground transitions so installed phones automatically pick up
 * new OTA bundles pushed to GitHub without user action.
 */
export function startAutomaticOtaWatcher(
  onUpdateFound?: (status: 'checking' | 'downloading' | 'up-to-date' | 'error', msg?: string) => void
): () => void {
  let lastRun = 0;
  const MIN_INTERVAL_MS = 3 * 60 * 1000;

  const run = async (force = false) => {
    const now = Date.now();
    if (!force && now - lastRun < MIN_INTERVAL_MS) return;
    lastRun = now;
    onUpdateFound?.('checking');
    const res = await checkAndApplyOtaUpdate({ autoReload: true });
    if (res.reason === 'up-to-date' || res.reason === 'unsupported') {
      onUpdateFound?.('up-to-date');
    } else if (res.reason === 'error') {
      onUpdateFound?.('error', res.error);
    }
  };

  run(true);

  const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
    if (nextState === 'active') {
      run(false);
    }
  });

  return () => sub.remove();
}

/**
 * Layer 2 (Server-Driven UI): fetches dynamic home tiles, banners, and feature flags
 * directly from ku-portal (/api/mobile/config) with offline AsyncStorage cache fallback.
 */
export async function fetchRemoteMobileConfig(): Promise<MobileRemoteConfig | null> {
  const base = getApiBase();
  try {
    const res = await fetch(`${base}/api/mobile/config`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = (await res.json()) as MobileRemoteConfig;
      await AsyncStorage.setItem(KEY_REMOTE_CONFIG, JSON.stringify(data)).catch(() => {});
      return data;
    }
  } catch {
    // fallback to cached config
  }
  try {
    const raw = await AsyncStorage.getItem(KEY_REMOTE_CONFIG);
    return raw ? (JSON.parse(raw) as MobileRemoteConfig) : null;
  } catch {
    return null;
  }
}
