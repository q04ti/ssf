import { t } from '../../lib/i18n';
import { CheckCircle2, KeyRound } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { ui } from '../../lib/ui';
import { AuthShell } from '../../components/AuthShell';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import { PasswordInput } from '../../components/PasswordInput';

export function ResetPasswordPage() {
  useDocumentTitle('Reset password | SSF Unit Hub');
  const { refreshAuth } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [checking, setChecking] = useState(true);
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const searchParams = new URLSearchParams(window.location.search);
    const urlError =
      searchParams.get('error_description') ||
      hashParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error');

    if (urlError) {
      setError(urlError.replace(/\+/g, ' '));
      setChecking(false);
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured.');
      setChecking(false);
      return;
    }

    const client = supabase;

    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setReady(true);
        setChecking(false);
      }
    });

    async function verifySession() {
      const { data: initial } = await client.auth.getSession();
      if (!active) return;
      if (initial.session) {
        setReady(true);
        setChecking(false);
        return;
      }

      const code = searchParams.get('code');
      if (code) {
        const { data: exData, error: exErr } = await client.auth.exchangeCodeForSession(code);
        if (!active) return;
        if (exErr) {
          setError(exErr.message);
          setChecking(false);
          return;
        }
        if (exData.session) {
          setReady(true);
          setChecking(false);
          return;
        }
      }

      setChecking(false);
    }

    void verifySession();

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await api.updatePassword(password);
      await refreshAuth();
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell variant="arches" heading="A fresh start" blurb="Choose a new password to get back in.">
      <div className={`${ui.panel} sm:!p-8`}>
        <h1 className="text-2xl font-bold text-ssf-ink">Set new password</h1>
        <p className="mt-1.5 text-sm text-ssf-muted">
          Choose a new password for your SSF Unit Hub account.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-ssf-danger-border bg-ssf-card px-4 py-3 text-sm text-ssf-danger">
            {error}
          </div>
        )}

        {done ? (
          <div role="status" className="mt-6 rounded-xl border border-ssf-border bg-ssf-subtle p-5">
            <CheckCircle2 className="h-7 w-7 text-ssf-green" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-ssf-ink">Password updated</h2>
            <p className="mt-1 text-sm text-ssf-muted">
              Your password has been changed. You can now log in with your new password.
            </p>
            <Link to="/auth/login" className={`${ui.btnPrimary} mt-5 w-full text-center`}>
              Log in with new password
            </Link>
          </div>
        ) : checking ? (
          <div className="mt-6 py-6 text-center text-sm text-ssf-muted">
            Verifying your reset link...
          </div>
        ) : !ready ? (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-ssf-muted">
              This password reset link is invalid or has expired. Request a new reset email to continue.
            </p>
            <Link to="/auth/forgot-password" className={`${ui.btnPrimary} w-full text-center`}>
              Request a new reset link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="new-password" className={ui.label}>
                New Password
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
                <PasswordInput
                  id="new-password"
                  
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('At least 6 characters')}
                  className={`${ui.input} pl-10`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="confirm-password" className={ui.label}>
                Confirm New Password
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ssf-muted" aria-hidden="true" />
                <PasswordInput
                  id="confirm-password"
                  
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className={`${ui.input} pl-10`}
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className={`${ui.btnPrimary} w-full`}>
              {submitting ? 'Updating...' : 'Update Password'}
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
