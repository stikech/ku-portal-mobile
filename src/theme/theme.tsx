import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'system' | 'light' | 'dark';
export type PaletteKey = 'ku' | 'arizona' | 'emerald' | 'violet' | 'coral' | 'graphite';

export interface PaletteSpec {
  key: PaletteKey;
  label: string;
  accent: string;
  accentStrong: string;
  accentDeep: string;
  accentDim: string;
  brand: string;
}

export const PALETTES: Record<PaletteKey, PaletteSpec> = {
  ku: {
    key: 'ku',
    label: 'Kozybayev',
    accent: '#05a4ba',
    accentStrong: '#0494a7',
    accentDeep: '#037a8a',
    accentDim: 'rgba(5, 164, 186, 0.13)',
    brand: '#05a4ba',
  },
  arizona: {
    key: 'arizona',
    label: 'Arizona',
    accent: '#ab0520',
    accentStrong: '#8b0015',
    accentDeep: '#0c234b',
    accentDim: 'rgba(171, 5, 32, 0.12)',
    brand: '#0c234b',
  },
  emerald: {
    key: 'emerald',
    label: 'Изумруд',
    accent: '#109968',
    accentStrong: '#0d7f56',
    accentDeep: '#0a6544',
    accentDim: 'rgba(16, 153, 104, 0.13)',
    brand: '#109968',
  },
  violet: {
    key: 'violet',
    label: 'Фиолет',
    accent: '#6d5ce7',
    accentStrong: '#5b4ad6',
    accentDeep: '#4838b8',
    accentDim: 'rgba(109, 92, 231, 0.13)',
    brand: '#6d5ce7',
  },
  coral: {
    key: 'coral',
    label: 'Коралл',
    accent: '#e05a47',
    accentStrong: '#c84836',
    accentDeep: '#a63829',
    accentDim: 'rgba(224, 90, 71, 0.13)',
    brand: '#e05a47',
  },
  graphite: {
    key: 'graphite',
    label: 'Графит',
    accent: '#475569',
    accentStrong: '#334155',
    accentDeep: '#1e293b',
    accentDim: 'rgba(71, 85, 105, 0.14)',
    brand: '#334155',
  },
};

export interface AppColors {
  dark: boolean;
  bg: string;
  page: string;
  card: string;
  card2: string;
  line: string;
  lineStrong: string;
  text: string;
  text2: string;
  muted: string;
  accent: string;
  accentStrong: string;
  accentDeep: string;
  accentDim: string;
  accentInk: string;
  brand: string;
  ok: string;
  okDim: string;
  warn: string;
  warnDim: string;
  danger: string;
  dangerDim: string;
  ringTrack: string;
  tabBg: string;
}

interface ThemeCtxValue {
  mode: ThemeMode;
  palette: PaletteKey;
  colors: AppColors;
  setMode: (m: ThemeMode) => void;
  setPalette: (p: PaletteKey) => void;
}

const ThemeCtx = createContext<ThemeCtxValue | null>(null);
const STORE_MODE = 'ku_mobile_theme_mode';
const STORE_PALETTE = 'ku_mobile_theme_palette';

export function scoreTone(score: number | null | undefined, colors: AppColors): string {
  if (score == null) return colors.muted;
  if (score >= 75) return colors.accent;
  if (score >= 50) return colors.warn;
  return colors.danger;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const sys = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [palette, setPaletteState] = useState<PaletteKey>('ku');

  useEffect(() => {
    AsyncStorage.multiGet([STORE_MODE, STORE_PALETTE]).then((pairs) => {
      const m = pairs[0]?.[1] as ThemeMode | null;
      const p = pairs[1]?.[1] as PaletteKey | null;
      if (m === 'light' || m === 'dark' || m === 'system') setModeState(m);
      if (p && p in PALETTES) setPaletteState(p);
    }).catch(() => {});
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(STORE_MODE, m).catch(() => {});
  };

  const setPalette = (p: PaletteKey) => {
    setPaletteState(p);
    AsyncStorage.setItem(STORE_PALETTE, p).catch(() => {});
  };

  const colors = useMemo<AppColors>(() => {
    const dark = mode === 'dark' || (mode === 'system' && sys === 'dark');
    const pal = PALETTES[palette] || PALETTES.ku;
    if (dark) {
      return {
        dark: true,
        bg: '#0c1117',
        page: '#111720',
        card: '#19222d',
        card2: '#202b38',
        line: '#283544',
        lineStrong: '#344457',
        text: '#f1f5f9',
        text2: '#cbd5e1',
        muted: '#8b99ab',
        accent: pal.accent,
        accentStrong: pal.accentStrong,
        accentDeep: pal.accent,
        accentDim: 'rgba(5, 164, 186, 0.2)',
        accentInk: '#ffffff',
        brand: pal.brand,
        ok: '#27b062',
        okDim: 'rgba(39, 176, 98, 0.16)',
        warn: '#eab308',
        warnDim: 'rgba(234, 179, 8, 0.16)',
        danger: '#ef4444',
        dangerDim: 'rgba(239, 68, 68, 0.16)',
        ringTrack: '#2a3747',
        tabBg: '#161e28',
      };
    }
    return {
      dark: false,
      bg: '#f4f5f3',
      page: '#f8f8f7',
      card: '#ffffff',
      card2: '#f3f6f7',
      line: '#e3e7ea',
      lineStrong: '#d3d9de',
      text: '#17202b',
      text2: '#3a4553',
      muted: '#6b7684',
      accent: pal.accent,
      accentStrong: pal.accentStrong,
      accentDeep: pal.accentDeep,
      accentDim: pal.accentDim,
      accentInk: '#ffffff',
      brand: pal.brand,
      ok: '#1f8f4e',
      okDim: 'rgba(31, 143, 78, 0.11)',
      warn: '#c98a06',
      warnDim: 'rgba(201, 138, 6, 0.13)',
      danger: '#d14343',
      dangerDim: 'rgba(209, 67, 67, 0.10)',
      ringTrack: '#e6eef0',
      tabBg: '#ffffff',
    };
  }, [mode, palette, sys]);

  return (
    <ThemeCtx.Provider value={{ mode, palette, colors, setMode, setPalette }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export function useTheme(): ThemeCtxValue {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
