import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/client';
import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  const setup = (onSubmit = vi.fn().mockResolvedValue(undefined)) => {
    render(<LoginForm onSubmit={onSubmit} />);
    return {
      onSubmit,
      user: userEvent.setup(),
      email: screen.getByLabelText(/email/i),
      password: screen.getByLabelText(/password/i),
      submit: screen.getByRole('button', { name: /sign in/i }),
    };
  };

  it('validates before submitting', async () => {
    const { user, email, submit, onSubmit } = setup();

    await user.type(email, 'not-an-email');
    await user.click(submit);

    expect(await screen.findByText(/enter a valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed credentials', async () => {
    const { user, email, password, submit, onSubmit } = setup();

    await user.type(email, '  ada@example.com ');
    await user.type(password, 'correct-horse');
    await user.click(submit);

    expect(onSubmit).toHaveBeenCalledWith({ email: 'ada@example.com', password: 'correct-horse' });
  });

  it('shows the server message when sign-in fails', async () => {
    const { user, email, password, submit } = setup(
      vi
        .fn()
        .mockRejectedValue(new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password')),
    );

    await user.type(email, 'ada@example.com');
    await user.type(password, 'wrong-password');
    await user.click(submit);

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('prevents double submission while signing in', async () => {
    let finish!: () => void;
    const { user, email, password, submit, onSubmit } = setup(
      vi.fn(() => new Promise<void>((resolve) => (finish = resolve))),
    );

    await user.type(email, 'ada@example.com');
    await user.type(password, 'correct-horse');
    await user.click(submit);

    expect(submit).toBeDisabled();
    await user.click(submit);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    finish();
  });
});
