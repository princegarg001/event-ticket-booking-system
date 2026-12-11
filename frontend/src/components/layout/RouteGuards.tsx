import { type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/features/auth/useAuth';
import { PageSpinner } from '@/components/ui/PageSpinner';

/** Sends anonymous visitors to sign in, then back to where they were going. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, initialising } = useAuth();
  const location = useLocation();
  if (initialising) return <PageSpinner />;
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <>{children}</>;
}

/** UI-level guard only; the API enforces the ADMIN role on every admin call regardless. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  return <RequireAuth>{isAdmin ? children : <Navigate to="/" replace />}</RequireAuth>;
}
