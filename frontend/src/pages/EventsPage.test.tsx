import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { aUser, WithAuth } from '@/test/auth';
import { anEvent, pageOf } from '@/test/fixtures';
import { renderWithProviders } from '@/test/render';
import { EventsPage } from './EventsPage';

vi.mock('@/lib/api/endpoints', () => ({
  api: { events: { search: vi.fn() }, bookings: { create: vi.fn() } },
}));
const search = vi.mocked(api.events.search);

const renderPage = (user: typeof aUser | null, route = '/') =>
  renderWithProviders(
    <WithAuth user={user}>
      <Routes>
        <Route path="/" element={<EventsPage />} />
        <Route path="/login" element={<p>Login screen</p>} />
      </Routes>
    </WithAuth>,
    { route },
  );

describe('EventsPage', () => {
  beforeEach(() => {
    search.mockReset();
  });

  it('lists events with price, seats and a working book button', async () => {
    search.mockResolvedValue(
      pageOf([anEvent(), anEvent({ id: 'e2', name: 'Opera', availableSeats: 0, soldOut: true })]),
    );
    renderPage(aUser);

    const jazz = (await screen.findByRole('heading', { name: 'Jazz Night' })).closest('article')!;
    expect(within(jazz).getByText(/25\.00/)).toBeInTheDocument();
    expect(within(jazz).getByText('40 seats left')).toBeInTheDocument();
    const opera = screen.getByRole('heading', { name: 'Opera' }).closest('article')!;
    expect(within(opera).getByRole('button', { name: 'Sold out' })).toBeDisabled();
    expect(screen.getByText('2 events found')).toBeInTheDocument();
  });

  it('opens the booking dialog for a signed-in user', async () => {
    search.mockResolvedValue(pageOf([anEvent()]));
    renderPage(aUser);

    await userEvent.click(await screen.findByRole('button', { name: 'Book tickets' }));

    expect(screen.getByRole('dialog', { name: /book jazz night/i })).toBeInTheDocument();
  });

  it('sends anonymous visitors to sign in instead', async () => {
    search.mockResolvedValue(pageOf([anEvent()]));
    renderPage(null);

    await userEvent.click(await screen.findByRole('button', { name: 'Book tickets' }));

    expect(screen.getByText('Login screen')).toBeInTheDocument();
  });

  it('reads filters from the URL and sends them to the API', async () => {
    search.mockResolvedValue(pageOf([]));
    renderPage(aUser, '/?category=music&maxPrice=30&page=1');

    expect(await screen.findByText(/no events match/i)).toBeInTheDocument();
    expect(search).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'music', maxPriceCents: 3000, offset: 12 }),
      expect.anything(),
    );
  });

  it('pages through results', async () => {
    search.mockResolvedValue(pageOf([anEvent()], 30));
    renderPage(aUser);

    await userEvent.click(await screen.findByRole('button', { name: 'Next' }));

    expect(search).toHaveBeenLastCalledWith(
      expect.objectContaining({ offset: 12 }),
      expect.anything(),
    );
  });

  it('offers a retry when loading fails', async () => {
    search
      .mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server'))
      .mockResolvedValue(pageOf([anEvent()]));
    renderPage(aUser);

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
  });
});
