import { ArrowRight, KeyRound, Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';

const DEMO_ACCOUNTS = [
  { label: 'Unit Admin (Karimbam)', email: 'admin@karimbam.demo', role: 'Unit Admin' },
  { label: 'Fahad Rahman (Gold)', email: 'fahad@karimbam.demo', role: 'Member' },
  { label: 'Anas K (Silver)', email: 'anas@karimbam.demo', role: 'Member' },
  { label: 'Platform Admin', email: 'platform@ssfhub.demo', role: 'Platform Owner' },
];

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const rawNext = params.get('next') || '/dashboard';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (demoEmail: string) => {
    setError(null);
    setSubmitting(true);
    try {
      await signIn(demoEmail, 'DemoPass123!');
      navigate(next, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-[20px] border border-[#D6DFC8] bg-white p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[#245330]">Welcome back</h1>
        <p className="mt-1.5 text-sm text-[#465F4C]">
          Log in to RSVP for unit programs, track points, or manage your unit.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-[#DFC896] bg-[#F5ECD7] px-3.5 py-2.5 text-sm text-[#9B3B2B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#1B3B24]">
              Email
            </label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#465F4C]" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] py-2.5 pl-10 pr-3 text-sm text-[#1B3B24] outline-none focus:border-[#356E3E] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="block text-sm font-medium text-[#1B3B24]">
                Password
              </label>
              <Link to="/auth/forgot-password" className="text-xs font-semibold text-[#356E3E] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative mt-1">
              <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#465F4C]" />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] py-2.5 pl-10 pr-3 text-sm text-[#1B3B24] outline-none focus:border-[#356E3E] focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#245330] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#356E3E] disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Log in'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#465F4C]">
          New here?{' '}
          <Link to="/auth/signup" className="font-semibold text-[#356E3E] hover:underline">
            Create an account
          </Link>
        </p>

        {api.isDemoMode && (
          <div className="mt-6 border-t border-[#D6DFC8] pt-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#465F4C]">
              Quick Demo Logins (Password: DemoPass123!)
            </p>
            <div className="mt-3 grid gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => quickLogin(acc.email)}
                  className="flex items-center justify-between rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] px-3.5 py-2.5 text-left text-xs font-medium text-[#1B3B24] transition hover:border-[#B6C89F] hover:bg-[#DCE5CD]/60"
                >
                  <span>{acc.label}</span>
                  <span className="rounded-full bg-[#DCE5CD] px-2.5 py-0.5 text-[11px] font-semibold text-[#245330]">
                    {acc.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
