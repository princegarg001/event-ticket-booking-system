import { render, screen } from '@testing-library/react';
import { App } from './App';

it('renders the shell with sign-in links for anonymous visitors', () => {
  render(<App />);
  expect(screen.getByRole('link', { name: /ticketly/i })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /sign up/i })).toBeInTheDocument();
});
