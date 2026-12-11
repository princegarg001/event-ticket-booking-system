import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/lib/api/endpoints';
import { type Booking } from '@/lib/api/types';
import { renderWithProviders } from '@/test/render';
import { MyBookingsPage } from './MyBookingsPage';

vi.mock('@/lib/api/endpoints', () => ({
  api: { bookings: { mine: vi.fn(), cancel: vi.fn() } },
}));
const mine = vi.mocked(api.bookings.mine);
const cancel = vi.mocked(api.bookings.cancel);

const booking = (overrides: Partial<Booking>): Booking => ({
  id: 'b1',
  eventId: 'e1',
  event: {
    id: 'e1',
    code: 'JAZZ',
    name: 'Jazz Night',
    venue: 'Blue Note',
    startsAt: '2030-01-20T19:00:00Z',
  },
  tickets: 2,
  unitPriceCents: 2500,
  totalCents: 5000,
  status: 'CONFIRMED',
  createdAt: '2030-01-01T00:00:00Z',
  cancelledAt: null,
  cancellable: true,
  ...overrides,
});

describe('MyBookingsPage', () => {
  beforeEach(() => {
    mine.mockReset();
    cancel.mockReset();
  });

  it('offers Cancel only on bookings the server marks cancellable', async () => {
    mine.mockResolvedValue({
      items: [
        booking({ id: 'b1', event: { ...booking({}).event, name: 'Upcoming Gig' } }),
        booking({
          id: 'b2',
          status: 'CANCELLED',
          cancellable: false,
          event: { ...booking({}).event, name: 'Cancelled Gig' },
        }),
        booking({
          id: 'b3',
          cancellable: false,
          event: { ...booking({}).event, name: 'Started Gig' },
        }),
      ],
      total: 3,
      limit: 10,
      offset: 0,
    });
    renderWithProviders(<MyBookingsPage />);

    const rows = await screen.findAllByRole('listitem');
    expect(within(rows[0]).getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
    expect(within(rows[1]).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    expect(within(rows[2]).queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
  });

  it('confirms, cancels, and refreshes the list', async () => {
    mine
      .mockResolvedValueOnce({ items: [booking({})], total: 1, limit: 10, offset: 0 })
      .mockResolvedValue({
        items: [booking({ status: 'CANCELLED', cancellable: false })],
        total: 1,
        limit: 10,
        offset: 0,
      });
    cancel.mockResolvedValue(booking({ status: 'CANCELLED', cancellable: false }));
    renderWithProviders(<MyBookingsPage />);
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: /cancel booking/i }));
    const dialog = screen.getByRole('dialog', { name: /cancel this booking/i });
    await user.click(within(dialog).getByRole('button', { name: /cancel booking/i }));

    expect(cancel).toHaveBeenCalledWith('b1');
    expect(await screen.findByText('Cancelled', { selector: 'span' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows an empty state with a way back to events', async () => {
    mine.mockResolvedValue({ items: [], total: 0, limit: 10, offset: 0 });
    renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse upcoming events/i })).toBeInTheDocument();
  });
});
