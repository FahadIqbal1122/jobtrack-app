// Who is logged in, plus login / register / logout, shared with every page via React context.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, refreshAccessToken, setAccessToken, setSessionExpiredHandler } from './api';
import type { TokenResponse, User } from './types';

interface AuthState {
  user: User | null;
  loading: boolean; // true while we check for an existing session on page load
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  // On page load: if the browser still has a valid refresh cookie, restore the session silently.
  useEffect(() => {
    let cancelled = false;
    refreshAccessToken()
      .then((ok) => (ok ? api<User>('/auth/me') : null))
      .then((me) => !cancelled && setUser(me))
      .catch(() => !cancelled && setUser(null))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // If a refresh fails mid-session (cookie expired), drop the user so routes redirect to /login.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setAccessToken(null);
      setUser(null);
      queryClient.clear();
    });
    return () => setSessionExpiredHandler(null);
  }, [queryClient]);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await api<TokenResponse>('/auth/login', { method: 'POST', body: { email, password } });
    setAccessToken(tokens.accessToken);
    setUser(await api<User>('/auth/me'));
  }, []);

  const register = useCallback(
    async (email: string, password: string, name?: string) => {
      await api<User>('/auth/register', { method: 'POST', body: { email, password, name: name || undefined } });
      await login(email, password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    try {
      await api<void>('/auth/logout', { method: 'POST' });
    } catch {
      // Even if the server call fails, forget the session locally.
    }
    setAccessToken(null);
    setUser(null);
    queryClient.clear(); // don't leave the previous user's data in the cache
  }, [queryClient]);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
