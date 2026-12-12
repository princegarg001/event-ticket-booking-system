import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ReactNode } from 'react';
import { MemoryRouter, Route, Routes, type MemoryRouterProps } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthState } from '@/features/auth/auth-context';
import { api } from '@/lib/api/endpoints';
import { LoginPage } from './LoginPage';
import { NotFoundPage } from './NotFoundPage';
import { RegisterPage } from './RegisterPage';

type InitialEntry = NonNullable<MemoryRouterProps['initialEntries']>[number];

function renderAt(
  entry: InitialEntry,
  page: ReactNode,
  login = vi.fn().mockResolvedValue(undefined),
) {
  const auth: AuthState = {
    user: null,
    initialising: false,
    isAdmin: false,
    login,
    logout: vi.fn(),
  };
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route path="/login" element={page} />
          <Route path="/register" element={page} />
          <Route path="/" element={<p>Events home</p>} />
          <Route path="/bookings" element={<p>My bookings screen</p>} />
          <Route path="*" element={page} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return { login, user: userEvent.setup() };
}

afterEach(() => vi.restoreAllMocks());

describe('LoginPage', () => {
  it('signs in and returns to the page that asked for authentication', async () => {
    const { login, user } = renderAt(
      { pathname: '/login', state: { from: '/bookings' } },
      <LoginPage />,
    );

    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'correct-horse');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(login).toHaveBeenCalledWith('ada@example.com', 'correct-horse');
    expect(await screen.findByText('My bookings screen')).toBeInTheDocument();
  });

  it('goes to the events page when nothing asked for authentication', async () => {
    const { user } = renderAt('/login', <LoginPage />);

    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'correct-horse');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Events home')).toBeInTheDocument();
  });

  it('links to registration', () => {
    renderAt('/login', <LoginPage />);

    expect(screen.getByRole('link', { name: /create an account/i })).toHaveAttribute(
      'href',
      '/register',
    );
  });
});

describe('RegisterPage', () => {
  it('creates the account, signs in with it, and lands on the events page', async () => {
    const register = vi.spyOn(api.auth, 'register').mockResolvedValue({
      id: 'u1',
      email: 'ada@example.com',
      name: 'Ada',
      role: 'USER',
    });
    const { login, user } = renderAt('/register', <RegisterPage />);

    await user.type(screen.getByLabelText(/full name/i), 'Ada');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/password/i), 'long-enough-password');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(register).toHaveBeenCalledWith({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'long-enough-password',
    });
    expect(login).toHaveBeenCalledWith('ada@example.com', 'long-enough-password');
    expect(await screen.findByText('Events home')).toBeInTheDocument();
  });

  it('links back to sign in', () => {
    renderAt('/register', <RegisterPage />);

    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
  });
});

describe('NotFoundPage', () => {
  it('explains the page is missing and links back to events', () => {
    renderAt('/no/such/page', <NotFoundPage />);

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to events/i })).toHaveAttribute('href', '/');
  });
});
