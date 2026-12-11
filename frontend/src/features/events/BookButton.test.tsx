import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { type EventItem } from '@/lib/api/types';
import { BookButton } from './BookButton';

const now = new Date('2030-01-10T12:00:00Z');
const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 'e1',
  code: 'JAZZ-1',
  name: 'Jazz Night',
  description: '',
  venue: 'Blue Note',
  category: 'music',
  startsAt: '2030-01-20T19:00:00Z',
  priceCents: 2500,
  totalSeats: 100,
  availableSeats: 10,
  soldOut: false,
  ...overrides,
});

describe('BookButton', () => {
  it('is enabled for an upcoming event with seats, and books on click', async () => {
    const onBook = vi.fn();
    render(<BookButton event={event()} now={now} onBook={onBook} />);

    const button = screen.getByRole('button', { name: /book tickets/i });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(onBook).toHaveBeenCalledTimes(1);
  });

  it('is disabled and says so when sold out', () => {
    render(
      <BookButton event={event({ availableSeats: 0, soldOut: true })} now={now} onBook={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('is disabled once the event has started', () => {
    render(
      <BookButton event={event({ startsAt: '2030-01-10T11:59:59Z' })} now={now} onBook={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
  });

  it('treats the exact start time as started', () => {
    render(
      <BookButton event={event({ startsAt: now.toISOString() })} now={now} onBook={vi.fn()} />,
    );

    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
  });
});
