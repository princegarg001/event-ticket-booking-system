import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { anAdmin, aUser, WithAuth } from '@/test/auth';
import { renderWithProviders } from '@/test/render';
import { type User } from '@/lib/api/types';
import { RequireAdmin, RequireAuth } from './RouteGuards';

const renderAt = (route: string, user: User | null) =>
  renderWithProviders(
    <WithAuth user={user}>
      <Routes>
        <Route path="/" element={<p>Home</p>} />
        <Route path="/login" element={<p>Login</p>} />
        <Route
          path="/bookings"
          element={
            <RequireAuth>
              <p>Bookings</p>
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <p>Admin</p>
            </RequireAdmin>
          }
        />
      </Routes>
    </WithAuth>,
    { route },
  );

describe('route guards', () => {
  it('sends anonymous visitors to sign in', () => {
    renderAt('/bookings', null);
    expect(screen.getByText('Login')).toBeInTheDocument();
  });

  it('lets signed-in users through', () => {
    renderAt('/bookings', aUser);
    expect(screen.getByText('Bookings')).toBeInTheDocument();
  });

  it('keeps regular users out of admin screens', () => {
    renderAt('/admin', aUser);
    expect(screen.getByText('Home')).toBeInTheDocument();
  });

  it('lets admins into admin screens', () => {
    renderAt('/admin', anAdmin);
    expect(screen.getByText('Admin')).toBeInTheDocument();
  });
});
