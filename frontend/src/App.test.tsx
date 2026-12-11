import { render, screen } from '@testing-library/react';
import { App } from './App';

it('renders the brand', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'Ticketly' })).toBeInTheDocument();
});
