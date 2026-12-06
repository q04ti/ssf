import { Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';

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
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-[20px] border border-[#D6DFC8] bg-white p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[#245330]">Reset password</h1>
        <p className="mt-1.5 text-sm text-[#465F4C]">
          Enter your email address and we will send you a password reset link.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-[#DFC896] bg-[#F5ECD7] px-3.5 py-2.5 text-sm text-[#9B3B2B]">
            {error}
          </div>
        )}

        {sent ? (
          <div className="mt-5 rounded-xl border border-[#B6C89F] bg-[#DCE5CD]/60 p-4 text-sm text-[#245330]">
            {api.isDemoMode
              ? 'Demo Mode: Password reset links are handled via Supabase Auth when connected. Use DemoPass123! for demo logins.'
              : 'Password reset link sent! Please check your inbox.'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-sm font-medium text-[#1B3B24]">
                Email
              </label>
              <div className="relative mt-1">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#465F4C]" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] py-2.5 pl-10 pr-3 text-sm text-[#1B3B24] outline-none focus:border-[#356E3E] focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#245330] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#356E3E] disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm">
          <Link to="/auth/login" className="font-semibold text-[#356E3E] hover:underline">
            Back to Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
