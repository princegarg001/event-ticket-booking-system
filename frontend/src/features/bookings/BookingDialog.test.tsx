import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { type Booking, type EventItem } from '@/lib/api/types';
import { renderWithProviders } from '@/test/render';
import { BookingDialog } from './BookingDialog';

vi.mock('@/lib/api/endpoints', () => ({ api: { bookings: { create: vi.fn() } } }));
const create = vi.mocked(api.bookings.create);

const event: EventItem = {
  id: 'e1',
  code: 'JAZZ-1',
  name: 'Jazz Night',
  description: '',
  venue: 'Blue Note',
  category: 'music',
  startsAt: '2030-01-20T19:00:00Z',
  priceCents: 2500,
  totalSeats: 100,
  availableSeats: 3,
  soldOut: false,
};

const booked = (tickets: number): Booking => ({
  id: 'b1',
  eventId: 'e1',
  event: {
    id: 'e1',
    code: 'JAZZ-1',
    name: 'Jazz Night',
    venue: 'Blue Note',
    startsAt: event.startsAt,
  },
  tickets,
  unitPriceCents: 2500,
  totalCents: 2500 * tickets,
  status: 'CONFIRMED',
  createdAt: '2030-01-10T00:00:00Z',
  cancelledAt: null,
  cancellable: true,
});

describe('BookingDialog', () => {
  // Block body on purpose: a function returned from beforeEach is run as a teardown, and
  // mockReset() returns the mock itself.
  beforeEach(() => {
    create.mockReset();
  });

  it('updates the total as tickets change and never exceeds available seats', async () => {
    renderWithProviders(<BookingDialog event={event} onClose={vi.fn()} />);
    const user = userEvent.setup();
    const more = screen.getByRole('button', { name: /more tickets/i });

    await user.click(more);
    await user.click(more);

    expect(screen.getByLabelText('Tickets')).toHaveValue(3);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('75.00');
    expect(more).toBeDisabled();
  });

  it('reuses the same idempotency key when the user retries after a failure', async () => {
    create
      .mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server'))
      .mockResolvedValueOnce(booked(1));
    renderWithProviders(<BookingDialog event={event} onClose={vi.fn()} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/cannot reach the server/i);
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/1 ticket booked/i)).toBeInTheDocument();
    const [firstKey, secondKey] = create.mock.calls.map(([, key]) => key);
    expect(firstKey).toBeTruthy();
    expect(secondKey).toBe(firstKey);
  });

  it('shows the business reason when the server refuses', async () => {
    create.mockRejectedValue(
      new ApiError(422, 'INSUFFICIENT_SEATS', 'Only 1 seat left; you asked for 2'),
    );
    renderWithProviders(<BookingDialog event={event} onClose={vi.fn()} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: /more tickets/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat left');
  });

  it('closes on Escape', async () => {
    const onClose = vi.fn();
    renderWithProviders(<BookingDialog event={event} onClose={onClose} />);

    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalled();
  });
});
