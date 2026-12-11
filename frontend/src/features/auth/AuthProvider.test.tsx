import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, AUTH_EXPIRED_EVENT, tokenStore } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { aUser } from '@/test/auth';
import { AuthProvider } from './AuthProvider';
import { useAuth } from './useAuth';

vi.mock('@/lib/api/endpoints', () => ({ api: { auth: { me: vi.fn(), login: vi.fn() } } }));
const me = vi.mocked(api.auth.me);
const login = vi.mocked(api.auth.login);

function Probe() {
  const auth = useAuth();
  return (
    <div>
      <p>{auth.initialising ? 'checking' : (auth.user?.name ?? 'anonymous')}</p>
      <button onClick={() => void auth.login('uma@example.com', 'pw')}>login</button>
      <button onClick={auth.logout}>logout</button>
    </div>
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    me.mockReset();
    login.mockReset();
  });

  it('starts anonymous without a stored token, without calling the API', () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    expect(screen.getByText('anonymous')).toBeInTheDocument();
    expect(me).not.toHaveBeenCalled();
  });

  it('restores the session from a stored token the server still accepts', async () => {
    tokenStore.set('good');
    me.mockResolvedValue(aUser);
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    expect(screen.getByText('checking')).toBeInTheDocument();
    expect(await screen.findByText('Uma')).toBeInTheDocument();
  });

  it('drops a stored token the server rejects', async () => {
    tokenStore.set('stale');
    me.mockImplementation(() => Promise.reject(new ApiError(401, 'UNAUTHORIZED', 'nope')));
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    expect(await screen.findByText('anonymous')).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });

  it('stores the token on login and forgets it on logout or expiry', async () => {
    login.mockResolvedValue({ accessToken: 'fresh', user: aUser });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'login' }));
    expect(await screen.findByText('Uma')).toBeInTheDocument();
    expect(tokenStore.get()).toBe('fresh');

    act(() => window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT)));
    await waitFor(() => expect(screen.getByText('anonymous')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'login' }));
    await user.click(await screen.findByRole('button', { name: 'logout' }));
    expect(screen.getByText('anonymous')).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });
});
