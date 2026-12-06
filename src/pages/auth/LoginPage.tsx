import { KeyRound, Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ui } from '../../lib/ui';

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const rawNext = params.get('next') || '/dashboard';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') && rawNext !== '/' ? rawNext : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResendMsg(null);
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

  const handleResendConfirmation = async () => {
    setError(null);
    setResendMsg(null);
    if (!email.trim()) {
      setError('Enter your email address above first, then click Resend confirmation email.');
      return;
    }
    setResending(true);
    try {
      await api.resendConfirmationEmail(email.trim());
      setResendMsg(`Confirmation link resent to ${email.trim()}. Check your inbox.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend confirmation email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className={`${ui.panel} p-6 sm:p-8`}>
        <h1 className="font-display text-2xl font-extrabold text-[#111A14]">Log in</h1>
        <p className="mt-1.5 text-sm text-[#4E5D53]">
          Sign in to RSVP for unit programs, track your points, or manage your unit.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-[10px] border border-[#E5C9C5] bg-white px-4 py-3 text-sm text-[#992B2B]">
            {error}
          </div>
        )}

        {resendMsg && (
          <div role="status" className="mt-4 rounded-[10px] border border-[#DCE3DD] bg-[#F7F9F7] px-4 py-3 text-sm text-[#1B4D3E]">
            {resendMsg}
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
                placeholder="Email address"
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
                placeholder="Password"
                className={`${ui.input} pl-10`}
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className={`${ui.btnPrimary} w-full`}>
            {submitting ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <div className="mt-5 space-y-2 border-t border-[#E7ECE8] pt-4 text-center text-sm text-[#4E5D53]">
          <p>
            New here?{' '}
            <Link to="/auth/signup" className="font-semibold text-[#1B4D3E] hover:underline">
              Create an account
            </Link>
          </p>
          <p>
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={resending}
              className="text-xs font-semibold text-[#1B4D3E] hover:underline disabled:opacity-50"
            >
              {resending ? 'Sending confirmation link...' : 'Need a new confirmation link? Resend email'}
            </button>
          </p>
        </div>
      </div>
    </main>
  );
}
