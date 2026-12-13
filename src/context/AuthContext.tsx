import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { LoginResponse, MobileRemoteConfig, PortalUser } from '../types/api';
import {
  apiRequest,
  getApiBase,
  getDeviceId,
  initApiClient,
  setApiBase as persistApiBase,
  setToken,
  setUnauthorizedHandler,
} from '../api/client';
import { fetchRemoteMobileConfig } from '../services/ota';

interface AuthCtxValue {
  ready: boolean;
  user: PortalUser | null;
  apiBase: string;
  unreadCount: number;
  remoteConfig: MobileRemoteConfig;
  login: (identifier: string, password: string, code?: string) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  refreshInboxCount: () => Promise<void>;
  refreshRemoteConfig: () => Promise<void>;
  changeApiBase: (url: string) => Promise<void>;
}

const AuthCtx = createContext<AuthCtxValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<PortalUser | null>(null);
  const [apiBase, setApiBaseState] = useState(getApiBase());
  const [unreadCount, setUnreadCount] = useState(0);
  const [remoteConfig, setRemoteConfig] = useState<MobileRemoteConfig>({
    otaEnabled: true,
    banners: [],
    extraTiles: [],
  });

  const refreshInboxCount = useCallback(async () => {
    try {
      const d = await apiRequest<{ items: Array<{ read?: boolean }>; unread?: number }>('/inbox');
      const count =
        typeof d.unread === 'number'
          ? d.unread
          : Array.isArray(d.items)
            ? d.items.filter((x) => !x.read).length
            : 0;
      setUnreadCount(count);
    } catch {
      // non-fatal
    }
  }, []);

  const refreshRemoteConfig = useCallback(async () => {
    const cfg = await fetchRemoteMobileConfig();
    if (cfg) setRemoteConfig(cfg);
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await apiRequest<{ user: PortalUser }>('/me');
    setUser(res.user);
    refreshInboxCount();
    refreshRemoteConfig();
  }, [refreshInboxCount, refreshRemoteConfig]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setUnreadCount(0);
    });
    (async () => {
      const { token, apiBase: base } = await initApiClient();
      setApiBaseState(base);
      fetchRemoteMobileConfig().then((cfg) => cfg && setRemoteConfig(cfg));
      if (token) {
        try {
          const res = await apiRequest<{ user: PortalUser }>('/me');
          setUser(res.user);
          refreshInboxCount();
        } catch {
          await setToken(null);
          setUser(null);
        }
      }
      setReady(true);
    })();
    return () => setUnauthorizedHandler(null);
  }, [refreshInboxCount]);

  const login = useCallback(
    async (identifier: string, password: string, code?: string): Promise<LoginResponse> => {
      const deviceId = await getDeviceId();
      const res = await apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: { identifier: identifier.trim(), password, ...(code ? { code: code.trim() } : {}), deviceId },
        skipAuth: true,
      });
      if (res.token && res.user) {
        await setToken(res.token);
        setUser(res.user);
        refreshInboxCount();
        refreshRemoteConfig();
      }
      return res;
    },
    [refreshInboxCount, refreshRemoteConfig]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST', body: {} });
    } catch {
      // ignore network error on logout
    }
    await setToken(null);
    setUser(null);
    setUnreadCount(0);
  }, []);

  const changeApiBase = useCallback(async (url: string) => {
    const next = await persistApiBase(url);
    setApiBaseState(next);
    await setToken(null);
    setUser(null);
    setUnreadCount(0);
    const cfg = await fetchRemoteMobileConfig();
    if (cfg) setRemoteConfig(cfg);
  }, []);

  return (
    <AuthCtx.Provider
      value={{
        ready,
        user,
        apiBase,
        unreadCount,
        remoteConfig,
        login,
        logout,
        refreshUser,
        refreshInboxCount,
        refreshRemoteConfig,
        changeApiBase,
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth(): AuthCtxValue {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
