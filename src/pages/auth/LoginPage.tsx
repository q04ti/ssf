import { KeyRound, Mail } from 'lucide-react';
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
      setError(err instanceof Error ? err.message : 'Login failed. Check your email and password and try again.');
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
      <div className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)] sm:p-8">
        <h1 className="font-display text-2xl font-extrabold text-[#14261B]">Welcome back</h1>
        <p className="mt-1.5 text-sm text-[#465F4C]">
          Log in to RSVP for unit programs, track your points, or manage your unit.
        </p>

        {error && (
          <div className="mt-4 rounded-[12px] border border-[#E5C9C5] bg-white px-4 py-3 text-sm text-[#9B3B2B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#465F4C]" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white py-2.5 pl-10 pr-3 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="login-password" className="block text-[13px] font-semibold text-[#14261B]">
                Password
              </label>
              <Link to="/auth/forgot-password" className="text-xs font-semibold text-[#356E3E] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#465F4C]" />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white py-2.5 pl-10 pr-3 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-[12px] bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125] disabled:opacity-50"
          >
            {submitting ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#465F4C]">
          New here?{' '}
          <Link to="/auth/signup" className="font-semibold text-[#356E3E] hover:underline">
            Create an account
          </Link>
        </p>

        {api.isDemoMode && (
          <div className="mt-6 border-t border-[#E5EAE6] pt-5">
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
                  className="flex min-h-[44px] items-center justify-between rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2.5 text-left text-xs font-medium text-[#14261B] transition duration-150 hover:border-[#245330] hover:bg-[#F5F8F4]"
                >
                  <span>{acc.label}</span>
                  <span className="text-[11px] font-semibold text-[#245330]">{acc.role}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
