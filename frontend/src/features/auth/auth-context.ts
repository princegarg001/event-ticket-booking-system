import { createContext } from 'react';
import { type User } from '@/lib/api/types';

export interface AuthState {
  user: User | null;
  /** True while a stored token is being validated on first load. */
  initialising: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);
