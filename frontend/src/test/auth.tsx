import { type ReactNode } from 'react';
import { vi } from 'vitest';
import { AuthContext, type AuthState } from '@/features/auth/auth-context';
import { type User } from '@/lib/api/types';

export const aUser: User = { id: 'u1', email: 'uma@example.com', name: 'Uma', role: 'USER' };
export const anAdmin: User = { id: 'a1', email: 'ada@example.com', name: 'Ada', role: 'ADMIN' };

/** Supplies a fixed auth state, so page tests need no network for identity. */
export function WithAuth({ user, children }: { user: User | null; children: ReactNode }) {
  const value: AuthState = {
    user,
    initialising: false,
    isAdmin: user?.role === 'ADMIN',
    login: vi.fn(),
    logout: vi.fn(),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
