import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/client';
import { api } from '@/lib/api/endpoints';
import { anEvent, pageOf } from '@/test/fixtures';
import { renderWithProviders } from '@/test/render';
import { AdminEventsPage } from './AdminEventsPage';

vi.mock('@/lib/api/endpoints', () => ({
  api: {
    events: {
      search: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      addSeats: vi.fn(),
    },
  },
}));
const events = vi.mocked(api.events);

describe('AdminEventsPage', () => {
  beforeEach(() => {
    Object.values(events).forEach((fn) => fn.mockReset());
    events.search.mockResolvedValue(pageOf([anEvent({ availableSeats: 60, totalSeats: 100 })]));
  });

  const row = async () => (await screen.findByText('Jazz Night')).closest('tr')!;

  it('lists events with capacity', async () => {
    renderWithProviders(<AdminEventsPage />);
    expect(within(await row()).getByText('60 / 100')).toBeInTheDocument();
  });

  it('adds seats and confirms', async () => {
    events.addSeats.mockResolvedValue(anEvent({ totalSeats: 110 }));
    renderWithProviders(<AdminEventsPage />);
    const user = userEvent.setup();

    await user.click(within(await row()).getByRole('button', { name: 'Add seats' }));
    const dialog = screen.getByRole('dialog');
    await user.clear(within(dialog).getByLabelText('Seats to add'));
    await user.type(within(dialog).getByLabelText('Seats to add'), '10');
    await user.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(events.addSeats).toHaveBeenCalledWith('e1', 10);
    expect(await screen.findByText('Added 10 seats.')).toBeInTheDocument();
  });

  it('edits only the changed fields', async () => {
    events.update.mockResolvedValue(anEvent({ name: 'Late Jazz' }));
    renderWithProviders(<AdminEventsPage />);
    const user = userEvent.setup();

    await user.click(within(await row()).getByRole('button', { name: 'Edit' }));
    const name = within(screen.getByRole('dialog')).getByLabelText('Name');
    await user.clear(name);
    await user.type(name, 'Late Jazz');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(events.update).toHaveBeenCalledWith('e1', { name: 'Late Jazz' });
  });

  it('explains why an event with bookings cannot be deleted', async () => {
    events.remove.mockImplementation(() =>
      Promise.reject(
        new ApiError(
          409,
          'EVENT_HAS_ACTIVE_BOOKINGS',
          'An event with confirmed bookings cannot be deleted',
        ),
      ),
    );
    renderWithProviders(<AdminEventsPage />);
    const user = userEvent.setup();

    await user.click(within(await row()).getByRole('button', { name: 'Delete' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete event' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(/confirmed bookings/i);
  });
});
