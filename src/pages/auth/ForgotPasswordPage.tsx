import { t } from '../../lib/i18n';
import { Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { ui } from '../../lib/ui';
import { AuthShell } from '../../components/AuthShell';
import { useDocumentTitle } from '../../lib/useDocumentTitle';

export function ForgotPasswordPage() {
  useDocumentTitle('Forgot password | SSF Unit Hub');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell variant="orbs" heading="It happens" blurb="We will email you a link to set a new password.">
      <div className={`${ui.panel} sm:!p-8`}>
        <h1 className="text-2xl font-bold text-ssf-ink">Reset password</h1>
        <p className="mt-1.5 text-sm text-ssf-muted">
          Enter your email address and we will send you a password reset link.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-ssf-danger-border bg-ssf-card px-4 py-3 text-sm text-ssf-danger">
            {error}
          </div>
        )}

        {sent ? (
          <div role="status" className="mt-5 rounded-xl border border-ssf-border bg-ssf-subtle p-4 text-sm text-ssf-green">
            Password reset link sent. Please check your inbox.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className={ui.label}>
                {t('Email')}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
                <input
                  id="reset-email"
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

            <button type="submit" disabled={submitting} className={`${ui.btnPrimary} w-full`}>
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm">
          <Link to="/auth/login" className="font-semibold text-ssf-green hover:underline">
            Back to Log in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
