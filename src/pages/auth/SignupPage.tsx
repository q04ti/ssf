import { t } from '../../lib/i18n';
import { CheckCircle2, KeyRound, Mail, Phone, User } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ui } from '../../lib/ui';
import { GoogleButton } from '../../components/GoogleButton';
import { AuthShell } from '../../components/AuthShell';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { PasswordInput } from '../../components/PasswordInput';
import { FieldError } from '../../components/FieldError';
import { fieldErrorProps } from '../../lib/fieldError';

export function SignupPage() {
  useDocumentTitle('Sign up | SSF Unit Hub');
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setPasswordError(null);
    setConfirmError(null);
    if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setConfirmError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const { needsEmailConfirmation } = await signUp(email, password, fullName, phone);
      if (needsEmailConfirmation) {
        setConfirmationSent(true);
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setResendMsg(null);
    setResending(true);
    try {
      await api.resendConfirmationEmail(email);
      setResendMsg(`Confirmation email resent to ${email}. Check your inbox.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend confirmation email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell variant="daisy" heading="Find your unit" blurb="Create an account to join programs and earn points.">
      <div className={`${ui.panel} sm:!p-8`}>
        <h1 className="text-2xl font-bold text-ssf-ink">{t('Create your account')}</h1>
        <p className="mt-1.5 text-sm text-ssf-muted">
          {t('Join your local SSF unit or register a new unit hub for your committee.')}
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-ssf-danger-border bg-ssf-card px-4 py-3 text-sm text-ssf-danger">
            {error}
          </div>
        )}

        {!confirmationSent && <GoogleButton />}

        {confirmationSent ? (
          <div role="status" className="mt-6 rounded-xl border border-ssf-border bg-ssf-subtle p-5">
            <CheckCircle2 className="h-7 w-7 text-ssf-green" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-ssf-ink">{t('Check your email')}</h2>
            <p className="mt-1 text-sm leading-relaxed text-ssf-muted">
              Your account has been created. Open the confirmation link sent to{' '}
              <strong className="text-ssf-ink">{email}</strong>, then log in to access your dashboard or create a unit.
            </p>
            {resendMsg && (
              <p role="status" className="mt-3 text-xs font-medium text-ssf-green">
                {resendMsg}
              </p>
            )}
            <div className="mt-5 flex flex-col gap-2.5">
              <Link to="/auth/login" className={`${ui.btnPrimary} w-full text-center`}>
                {t('Go to Log in')}
              </Link>
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className={`${ui.btnSecondary} w-full text-xs`}
              >
                {resending ? 'Resending confirmation email...' : 'Resend confirmation email'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="signup-name" className={ui.label}>
                {t('Full Name')}
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
                <input
                  id="signup-name"
                  type="text"
                  required
                  value={fullName}
                  autoComplete="name"
                  autoCapitalize="words"
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t('Your full name')}
                  className={`${ui.input} pl-10`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-email" className={ui.label}>
                {t('Email')}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
                <input
                  id="signup-email"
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
              <label htmlFor="signup-phone" className={ui.label}>
                Phone <span className="text-xs font-normal text-ssf-muted">(optional, kept private)</span>
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
                <input
                  id="signup-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t('Phone number')}
                  className={`${ui.input} pl-10`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-password" className={ui.label}>
                {t('Password')}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
                <PasswordInput
                  id="signup-password"
                  {...fieldErrorProps('signup-password', passwordError)}
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError(null);
                    setConfirmError(null);
                  }}
                  placeholder={t('At least 6 characters')}
                  className={`${ui.input} pl-10`}
                />
              </div>
              <FieldError id="signup-password" message={passwordError} />
            </div>

            <div>
              <label htmlFor="signup-confirm-password" className={ui.label}>
                {t('Confirm password')}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
                <PasswordInput
                  id="signup-confirm-password"
                  {...fieldErrorProps('signup-confirm-password', confirmError)}
                  required
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setConfirmError(null);
                  }}
                  placeholder={t('Re-enter your password')}
                  className={`${ui.input} pl-10`}
                />
              </div>
              <FieldError id="signup-confirm-password" message={confirmError} />
            </div>

            <button type="submit" disabled={submitting} className={`${ui.btnPrimary} w-full`}>
              {submitting ? 'Creating account...' : 'Sign up'}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-ssf-muted">
          Already have an account?{' '}
          <Link to="/auth/login" className="font-semibold text-ssf-green hover:underline">
            {t('Log in')}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
