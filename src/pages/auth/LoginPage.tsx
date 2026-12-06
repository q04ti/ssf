import { KeyRound, Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ui } from '../../lib/ui';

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
    <main className="mx-auto max-w-md px-4 py-12">
      <div className={`${ui.panel} p-6 sm:p-8`}>
        <h1 className="font-display text-2xl font-extrabold text-[#111A14]">Welcome back</h1>
        <p className="mt-1.5 text-sm text-[#4E5D53]">
          Log in to RSVP for unit programs, track your points, or manage your unit.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-[10px] border border-[#E5C9C5] bg-white px-4 py-3 text-sm text-[#992B2B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className={ui.label}>
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4E5D53]" aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`${ui.input} pl-10`}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="login-password" className="text-[13px] font-semibold text-[#111A14]">
                Password
              </label>
              <Link to="/auth/forgot-password" className="text-xs font-semibold text-[#1B4D3E] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4E5D53]" aria-hidden="true" />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`${ui.input} pl-10`}
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className={`${ui.btnPrimary} w-full`}>
            {submitting ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#4E5D53]">
          New here?{' '}
          <Link to="/auth/signup" className="font-semibold text-[#1B4D3E] hover:underline">
            Create an account
          </Link>
        </p>

        {api.isDemoMode && (
          <div className="mt-6 border-t border-[#E7ECE8] pt-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4E5D53]">
              Demo Accounts (Password: DemoPass123!)
            </p>
            <div className="mt-3 grid gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => quickLogin(acc.email)}
                  className="flex min-h-[44px] items-center justify-between rounded-[10px] border border-[#DCE3DD] bg-white px-3.5 py-2 text-left text-xs font-medium text-[#111A14] hover:border-[#1B4D3E] hover:bg-[#F7F9F7]"
                >
                  <span>{acc.label}</span>
                  <span className="text-[11px] font-semibold text-[#1B4D3E]">{acc.role}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
