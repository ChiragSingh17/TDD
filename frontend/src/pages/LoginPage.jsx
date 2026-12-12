import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, Mail } from 'lucide-react';

import AuthShell from '../components/AuthShell.jsx';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/';

  const handleChange = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await login({ email: form.email, password: form.password });
      toast.success('Welcome back!');
      navigate(redirectTo, { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to book tickets and manage your plans."
      footer={
        <>
          New to Eventide?{' '}
          <Link to="/register" className="font-semibold text-brand-300 hover:text-brand-200">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="login-email">
            Email address
          </label>
          <div className="relative">
            <Mail className="input-icon" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={handleChange('email')}
              placeholder="you@example.com"
              className="input pl-11"
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="login-password">
            Password
          </label>
          <div className="relative">
            <Lock className="input-icon" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={form.password}
              onChange={handleChange('password')}
              placeholder="Your password"
              className="input px-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-500 transition hover:text-slate-200"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
          {submitting ? <Spinner className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="mt-6 rounded-2xl border border-white/10 bg-ink-950/60 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
          Demo access
        </p>
        <div className="mt-2 space-y-1 text-xs text-slate-400">
          <p>
            Customer: <span className="text-slate-200">demo@eventide.test</span> /{' '}
            <span className="text-slate-200">Demo@12345</span>
          </p>
          <p>
            Admin: <span className="text-slate-200">admin@eventide.test</span> /{' '}
            <span className="text-slate-200">Admin@12345</span>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
