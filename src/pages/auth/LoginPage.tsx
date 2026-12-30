import { t } from '../../lib/i18n';
import { KeyRound, Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ui } from '../../lib/ui';
import { GoogleButton } from '../../components/GoogleButton';
import { AuthShell } from '../../components/AuthShell';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { PasswordInput } from '../../components/PasswordInput';

export function LoginPage() {
  useDocumentTitle('Log in | SSF Unit Hub');
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const rawNext = params.get('next') || '/dashboard';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/\\') && rawNext !== '/' ? rawNext : '/dashboard';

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
    <AuthShell variant="ribbon" heading="Welcome back" blurb="Pick up where your unit left off.">
      <div className={`${ui.panel} sm:!p-8`}>
        <h1 className="text-2xl font-bold text-ssf-ink">{t('Log in')}</h1>
        <p className="mt-1.5 text-sm text-ssf-muted">
          {t('Sign in to RSVP for unit programs, track your points, or manage your unit.')}
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-ssf-danger-border bg-ssf-card px-4 py-3 text-sm text-ssf-danger">
            {error}
          </div>
        )}

        {resendMsg && (
          <div role="status" className="mt-4 rounded-xl border border-ssf-border bg-ssf-subtle px-4 py-3 text-sm text-ssf-green">
            {resendMsg}
          </div>
        )}

        <GoogleButton next={next} />

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className={ui.label}>
              {t('Email')}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
              <input
                id="login-email"
                type="email"
                inputMode="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('Email address')}
                className={`${ui.input} pl-10`}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="login-password" className="text-[13px] font-semibold text-ssf-ink">
                {t('Password')}
              </label>
              <Link to="/auth/forgot-password" className="inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline">
                {t('Forgot password?')}
              </Link>
            </div>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
              <PasswordInput
                id="login-password"
                
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('Password')}
                className={`${ui.input} pl-10`}
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className={`${ui.btnPrimary} w-full`}>
            {submitting ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <div className="mt-5 space-y-2 border-t border-ssf-divider pt-4 text-center text-sm text-ssf-muted">
          <p>
            New here?{' '}
            <Link to="/auth/signup" className="font-semibold text-ssf-green hover:underline">
              {t('Create an account')}
            </Link>
          </p>
          <p>
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={resending}
              className="inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline disabled:opacity-50"
            >
              {resending ? 'Sending confirmation link...' : 'Need a new confirmation link? Resend email'}
            </button>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
