import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../lib/auth';
import ErrorAlert from '../components/ErrorAlert';
import AuthCard from './AuthCard';

const schema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});
type Values = z.infer<typeof schema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<unknown>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  // Go back to the page the user originally wanted, or the list.
  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname ?? '/applications';

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError(null);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err);
    }
  });

  return (
    <AuthCard title="Welcome back" subtitle="Log in to track your job applications">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <ErrorAlert error={error} />
        <label className="block">
          <span className="label">Email</span>
          <input type="email" className="input" autoComplete="email" autoFocus {...register('email')} />
          {errors.email && <p className="field-error">{errors.email.message}</p>}
        </label>
        <label className="block">
          <span className="label">Password</span>
          <input type="password" className="input" autoComplete="current-password" {...register('password')} />
          {errors.password && <p className="field-error">{errors.password.message}</p>}
        </label>
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
        <p className="text-center text-sm text-slate-500">
          No account?{' '}
          <Link to="/register" className="font-medium text-indigo-600 hover:underline">
            Create one
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
