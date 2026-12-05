import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../api/client';
import { keys } from '../api/hooks';
import type { AuthResponse, User } from '../api/types';

export interface AuthState {
  user: User | null;
  /** True while a stored token is being checked against the API. */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  logout: () => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [token, setToken] = useState<string | null>(() => tokenStore.get());

  const me = useQuery({
    queryKey: keys.me,
    queryFn: () => api<User>('/me'),
    enabled: !!token,
    retry: false,
    staleTime: 5 * 60_000,
  });

  const logout = useCallback(() => {
    tokenStore.set(null);
    setToken(null);
    qc.clear();
  }, [qc]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  const accept = useCallback(
    (res: AuthResponse) => {
      tokenStore.set(res.accessToken);
      qc.clear();
      qc.setQueryData(keys.me, res.user);
      setToken(res.accessToken);
    },
    [qc],
  );

  const login = useCallback(
    async (email: string, password: string) =>
      accept(await api<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } })),
    [accept],
  );

  const register = useCallback(
    async (email: string, password: string, displayName: string) =>
      accept(
        await api<AuthResponse>('/auth/register', {
          method: 'POST',
          body: { email, password, displayName },
        }),
      ),
    [accept],
  );

  const value = useMemo<AuthState>(
    () => ({
      user: token ? (me.data ?? null) : null,
      loading: !!token && me.isPending,
      login,
      register,
      logout,
    }),
    [token, me.data, me.isPending, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
