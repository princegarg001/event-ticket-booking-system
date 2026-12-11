import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { AUTH_EXPIRED_EVENT, tokenStore } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { type User } from '@/lib/api/types';
import { AuthContext, type AuthState } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initialising, setInitialising] = useState(() => tokenStore.get() !== null);

  // Validate a remembered token once; the server is the source of truth for who we are.
  useEffect(() => {
    if (!tokenStore.get()) return;
    const controller = new AbortController();
    api.auth
      .me(controller.signal)
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setInitialising(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.auth.login({ email, password });
    tokenStore.set(result.accessToken);
    setUser(result.user);
    return result.user;
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, initialising, isAdmin: user?.role === 'ADMIN', login, logout }),
    [user, initialising, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
