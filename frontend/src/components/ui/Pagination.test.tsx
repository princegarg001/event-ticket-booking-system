import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('is hidden when everything fits on one page', () => {
    const { container } = render(<Pagination page={0} pageSize={12} total={12} onPage={vi.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('moves forward from the first page, where going back is disabled', async () => {
    const onPage = vi.fn();
    render(<Pagination page={0} pageSize={12} total={30} onPage={onPage} />);

    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /next/i }));

    expect(onPage).toHaveBeenCalledWith(1);
  });

  it('moves back from the last page, where going forward is disabled', async () => {
    const onPage = vi.fn();
    render(<Pagination page={2} pageSize={12} total={30} onPage={onPage} />);

    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /previous/i }));

    expect(onPage).toHaveBeenCalledWith(1);
  });
});
