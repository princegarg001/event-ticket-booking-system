import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/client';
import { type EventItem } from '@/lib/api/types';
import { changedFields } from './event-form-values';
import { EventForm } from './EventForm';

const existing: EventItem = {
  id: 'e1',
  code: 'JAZZ-1',
  name: 'Jazz Night',
  description: 'Live',
  venue: 'Blue Note',
  category: 'music',
  startsAt: '2031-01-20T19:00:00.000Z',
  priceCents: 2500,
  totalSeats: 100,
  availableSeats: 60,
  soldOut: false,
};

describe('EventForm', () => {
  it('submits normalised values with the price in cents', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventForm submitLabel="Create event" onSubmit={onSubmit} onCancel={vi.fn()} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Code'), 'rock-2031');
    await user.type(screen.getByLabelText('Category'), 'Music');
    await user.type(screen.getByLabelText('Name'), 'Rock Night');
    await user.type(screen.getByLabelText('Venue'), 'Arena');
    await user.type(screen.getByLabelText('Starts at'), '2031-05-01T20:00');
    await user.clear(screen.getByLabelText('Price'));
    await user.type(screen.getByLabelText('Price'), '19.99');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'ROCK-2031',
        category: 'music',
        priceCents: 1999,
        totalSeats: 100,
      }),
    );
  });

  it('rejects a past start time and an invalid code before calling the API', async () => {
    const onSubmit = vi.fn();
    render(<EventForm submitLabel="Create event" onSubmit={onSubmit} onCancel={vi.fn()} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Code'), 'a b');
    await user.type(screen.getByLabelText('Starts at'), '2001-01-01T10:00');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText(/must be in the future/i)).toBeInTheDocument();
    expect(screen.getByText(/letters, digits or hyphens/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('puts business errors on the field they concern', async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(
        new ApiError(
          422,
          'SEATS_BELOW_SOLD',
          'Capacity cannot be lower than the 40 seats already sold',
        ),
      );
    render(
      <EventForm initial={existing} submitLabel="Save" onSubmit={onSubmit} onCancel={vi.fn()} />,
    );

    await userEvent.click(screen.getByRole('button', { name: /save/i }));

    expect(await screen.findByText(/40 seats already sold/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Total seats')).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('changedFields', () => {
  it('returns only what differs, so a PATCH never overwrites untouched fields', () => {
    expect(
      changedFields(existing, {
        code: 'JAZZ-1',
        name: 'Late Jazz',
        description: 'Live',
        venue: 'Blue Note',
        category: 'music',
        startsAt: '2031-01-20T19:00:00.000Z',
        priceCents: 3000,
        totalSeats: 100,
      }),
    ).toEqual({ name: 'Late Jazz', priceCents: 3000 });
  });
});
