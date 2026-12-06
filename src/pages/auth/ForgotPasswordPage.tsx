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
      <div className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)] sm:p-8">
        <h1 className="font-display text-2xl font-extrabold text-[#14261B]">Reset password</h1>
        <p className="mt-1.5 text-sm text-[#465F4C]">
          Enter your email address and we will send you a password reset link.
        </p>

        {error && (
          <div className="mt-4 rounded-[12px] border border-[#E5C9C5] bg-white px-4 py-3 text-sm text-[#9B3B2B]">
            {error}
          </div>
        )}

        {sent ? (
          <div className="mt-5 rounded-[12px] border border-[#D6DFC8] bg-white p-4 text-sm text-[#245330]">
            {api.isDemoMode
              ? 'Demo Mode: Password reset links are handled via Supabase Auth when connected. Use DemoPass123! for demo logins.'
              : 'Password reset link sent. Please check your inbox.'}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="reset-email" className="mb-1.5 block text-[13px] font-semibold text-[#14261B]">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#465F4C]" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="min-h-[44px] w-full rounded-[12px] border border-[#D6DFC8] bg-white py-2.5 pl-10 pr-3 text-sm text-[#14261B] outline-none transition duration-150 focus:border-[#245330] focus:ring-2 focus:ring-[#245330]/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] w-full rounded-[12px] bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125] disabled:opacity-50"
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
