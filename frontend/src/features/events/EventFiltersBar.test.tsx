import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventFiltersBar } from './EventFiltersBar';
import { type FilterForm } from './useEventFilters';

const empty: FilterForm = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

function setup(value: Partial<FilterForm> = {}) {
  const onChange = vi.fn();
  const onReset = vi.fn();
  render(<EventFiltersBar value={{ ...empty, ...value }} onChange={onChange} onReset={onReset} />);
  return { onChange, onReset, user: userEvent.setup() };
}

describe('EventFiltersBar', () => {
  it('reports the search text once typing pauses, not per keystroke', async () => {
    const { onChange, user } = setup();

    await user.type(screen.getByLabelText(/search events/i), 'jazz');

    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ name: 'jazz' }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('reports the venue once typing pauses', async () => {
    const { onChange, user } = setup();

    await user.type(screen.getByLabelText(/venue/i), 'Arena');

    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ venue: 'Arena' }));
  });

  it('reports category, date and price refinements immediately', async () => {
    const { onChange, user } = setup();

    await user.selectOptions(screen.getByLabelText(/category/i), 'music');
    await user.type(screen.getByLabelText(/^from$/i), '2027-01-05');
    await user.type(screen.getByLabelText(/^to$/i), '2027-01-09');
    await user.type(screen.getByLabelText(/min price/i), '5');
    await user.type(screen.getByLabelText(/max price/i), '9');

    expect(onChange).toHaveBeenCalledWith({ category: 'music' });
    expect(onChange).toHaveBeenCalledWith({ from: '2027-01-05' });
    expect(onChange).toHaveBeenCalledWith({ to: '2027-01-09' });
    expect(onChange).toHaveBeenCalledWith({ minPrice: '5' });
    expect(onChange).toHaveBeenCalledWith({ maxPrice: '9' });
  });

  it('does not let the end date precede the start date', () => {
    setup({ from: '2027-01-05' });

    expect(screen.getByLabelText(/^to$/i)).toHaveAttribute('min', '2027-01-05');
  });

  it('offers to clear filters only when some are set', () => {
    setup();
    expect(screen.queryByRole('button', { name: /clear all filters/i })).not.toBeInTheDocument();
  });

  it('clears every filter at once', async () => {
    const { onReset, user } = setup({ name: 'jazz', category: 'music' });

    await user.click(screen.getByRole('button', { name: /clear all filters/i }));

    expect(onReset).toHaveBeenCalledOnce();
  });

  it('folds refinements behind a toggle that counts the active ones', async () => {
    const { user } = setup({ venue: 'Arena', minPrice: '5' });
    const toggle = screen.getByRole('button', { name: /hide filters/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await user.click(toggle);

    expect(screen.getByRole('button', { name: 'More filters (2)' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });
});
