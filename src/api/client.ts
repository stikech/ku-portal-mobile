import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

export const DEFAULT_API_BASE: string =
  (Constants.expoConfig?.extra?.defaultApiBase as string) || 'https://ku-portal.alwaysdata.net';

export const PRESET_SERVERS = [
  { label: 'Production (alwaysdata)', url: 'https://ku-portal.alwaysdata.net' },
  { label: 'Android Emulator Local', url: 'http://10.0.2.2:3001' },
  { label: 'iOS Simulator / Localhost', url: 'http://127.0.0.1:3001' },
];

const KEY_TOKEN = 'ku_portal_token';
const KEY_API_BASE = 'ku_portal_api_base';
const KEY_DEVICE_ID = 'ku_portal_device_id';

let cachedToken: string | null = null;
let cachedApiBase: string = DEFAULT_API_BASE;
let onUnauthorizedCb: (() => void) | null = null;

export function setUnauthorizedHandler(cb: (() => void) | null) {
  onUnauthorizedCb = cb;
}

export async function initApiClient(): Promise<{ token: string | null; apiBase: string }> {
  const savedBase = await AsyncStorage.getItem(KEY_API_BASE).catch(() => null);
  cachedApiBase = normalizeBase(savedBase || DEFAULT_API_BASE);
  let tok: string | null = null;
  if (Platform.OS === 'web') {
    tok = await AsyncStorage.getItem(KEY_TOKEN).catch(() => null);
  } else {
    tok = await SecureStore.getItemAsync(KEY_TOKEN).catch(() => null);
  }
  cachedToken = tok;
  return { token: tok, apiBase: cachedApiBase };
}

export function normalizeBase(url: string): string {
  const clean = String(url || '').trim().replace(/\/+$/, '');
  return clean || DEFAULT_API_BASE;
}

export function getApiBase(): string {
  return cachedApiBase;
}

export async function setApiBase(url: string): Promise<string> {
  const next = normalizeBase(url);
  cachedApiBase = next;
  await AsyncStorage.setItem(KEY_API_BASE, next);
  return next;
}

export function getToken(): string | null {
  return cachedToken;
}

export async function setToken(token: string | null): Promise<void> {
  cachedToken = token;
  if (Platform.OS === 'web') {
    if (token) await AsyncStorage.setItem(KEY_TOKEN, token);
    else await AsyncStorage.removeItem(KEY_TOKEN);
    return;
  }
  if (token) await SecureStore.setItemAsync(KEY_TOKEN, token);
  else await SecureStore.deleteItemAsync(KEY_TOKEN).catch(() => {});
}

export async function getDeviceId(): Promise<string> {
  let id = await AsyncStorage.getItem(KEY_DEVICE_ID).catch(() => null);
  if (!id) {
    id = `mob-${Platform.OS}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    await AsyncStorage.setItem(KEY_DEVICE_ID, id).catch(() => {});
  }
  return id;
}

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: any; headers?: Record<string, string>; skipAuth?: boolean } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(!options.skipAuth && cachedToken ? { Authorization: `Bearer ${cachedToken}` } : {}),
    ...(options.headers || {}),
  };

  const url = `${cachedApiBase}/api${path.startsWith('/') ? path : '/' + path}`;
  const res = await fetch(url, {
    method: options.method || (options.body !== undefined ? 'POST' : 'GET'),
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 401 && cachedToken && !options.skipAuth) {
    await setToken(null);
    if (onUnauthorizedCb) onUnauthorizedCb();
    throw new ApiError('Сессия истекла', 401);
  }

  const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
  if (!res.ok) {
    throw new ApiError(data?.error || `Ошибка сервера (${res.status})`, res.status, data);
  }
  return data as T;
}
