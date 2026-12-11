import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthCard } from '@/components/layout/AuthCard';
import { LoginForm } from '@/features/auth/LoginForm';
import { useAuth } from '@/features/auth/useAuth';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to book and manage your tickets"
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm
        onSubmit={async ({ email, password }) => {
          await login(email, password);
          navigate(from, { replace: true });
        }}
      />
    </AuthCard>
  );
}
