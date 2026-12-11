import { Link, useNavigate } from 'react-router-dom';
import { AuthCard } from '@/components/layout/AuthCard';
import { RegisterForm } from '@/features/auth/RegisterForm';
import { useAuth } from '@/features/auth/useAuth';
import { api } from '@/lib/api/endpoints';

export function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  return (
    <AuthCard
      title="Create your account"
      subtitle="It takes less than a minute"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm
        onSubmit={async (values) => {
          await api.auth.register(values);
          await login(values.email, values.password);
          navigate('/', { replace: true });
        }}
      />
    </AuthCard>
  );
}
