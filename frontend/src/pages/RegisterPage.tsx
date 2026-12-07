import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../lib/auth';
import { ApiError } from '../lib/api';
import ErrorAlert from '../components/ErrorAlert';
import AuthCard from './AuthCard';

// Same rules as the API's RegisterRequest, so most mistakes are caught before sending.
const schema = z
  .object({
    name: z.string().trim().max(255),
    email: z.email('Enter a valid email'),
    password: z.string().min(8, 'At least 8 characters').max(72, 'At most 72 characters'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });
type Values = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<unknown>(null);
  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setError(null);
    try {
      await registerUser(email, password, name);
      navigate('/applications', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setFieldError('email', { message: 'An account with this email already exists' });
      } else if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        for (const [field, message] of Object.entries(err.fieldErrors)) {
          setFieldError(field as keyof Values, { message });
        }
      } else {
        setError(err);
      }
    }
  });

  return (
    <AuthCard title="Create your account" subtitle="Start tracking every application in one place">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <ErrorAlert error={error} />
        <label className="block">
          <span className="label">Name (optional)</span>
          <input className="input" autoComplete="name" autoFocus {...register('name')} />
        </label>
        <label className="block">
          <span className="label">Email</span>
          <input type="email" className="input" autoComplete="email" {...register('email')} />
          {errors.email && <p className="field-error">{errors.email.message}</p>}
        </label>
        <label className="block">
          <span className="label">Password</span>
          <input type="password" className="input" autoComplete="new-password" {...register('password')} />
          {errors.password && <p className="field-error">{errors.password.message}</p>}
        </label>
        <label className="block">
          <span className="label">Confirm password</span>
          <input type="password" className="input" autoComplete="new-password" {...register('confirm')} />
          {errors.confirm && <p className="field-error">{errors.confirm.message}</p>}
        </label>
        <button type="submit" className="btn-primary w-full" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}
