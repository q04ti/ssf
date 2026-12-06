import { Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { ui } from '../../lib/ui';

export function ForgotPasswordPage() {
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
    <main className="mx-auto max-w-md px-4 py-12">
      <div className={`${ui.panel} p-6 sm:p-8`}>
        <h1 className="font-display text-2xl font-extrabold text-[#111A14]">Reset password</h1>
        <p className="mt-1.5 text-sm text-[#4E5D53]">
          Enter your email address and we will send you a password reset link.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-[10px] border border-[#E5C9C5] bg-white px-4 py-3 text-sm text-[#992B2B]">
            {error}
          </div>
        )}

        {sent ? (
          <div role="status" className="mt-5 rounded-[10px] border border-[#DCE3DD] bg-[#F7F9F7] p-4 text-sm text-[#1B4D3E]">
            {api.isDemoMode
              ? 'Local preview mode: Password reset links are handled via Supabase Auth when connected.'
              : 'Password reset link sent. Please check your inbox.'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className={ui.label}>
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4E5D53]" aria-hidden="true" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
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
          <Link to="/auth/login" className="font-semibold text-[#1B4D3E] hover:underline">
            Back to Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
