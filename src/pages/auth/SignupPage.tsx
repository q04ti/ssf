import { CheckCircle2, KeyRound, Mail, Phone, User } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { ui } from '../../lib/ui';

export function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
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
    <main className="mx-auto max-w-md px-4 py-12">
      <div className={`${ui.panel} p-6 sm:p-8`}>
        <h1 className="font-display text-2xl font-extrabold text-[#111A14]">Create your account</h1>
        <p className="mt-1.5 text-sm text-[#4E5D53]">
          Join your local SSF unit or register a new unit hub for your committee.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-[10px] border border-[#E5C9C5] bg-white px-4 py-3 text-sm text-[#992B2B]">
            {error}
          </div>
        )}

        {confirmationSent ? (
          <div role="status" className="mt-6 rounded-[10px] border border-[#DCE3DD] bg-[#F7F9F7] p-5">
            <CheckCircle2 className="h-7 w-7 text-[#1B4D3E]" aria-hidden="true" />
            <h2 className="font-display mt-3 text-lg font-bold text-[#111A14]">Check your email</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#4E5D53]">
              Your account has been created. Open the confirmation link sent to{' '}
              <strong className="text-[#111A14]">{email}</strong>, then log in to access your dashboard or create a unit.
            </p>
            {resendMsg && (
              <p role="status" className="mt-3 text-xs font-medium text-[#1B4D3E]">
                {resendMsg}
              </p>
            )}
            <div className="mt-5 flex flex-col gap-2.5">
              <Link to="/auth/login" className={`${ui.btnPrimary} w-full text-center`}>
                Go to Log in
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
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4E5D53]" aria-hidden="true" />
                <input
                  id="signup-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className={`${ui.input} pl-10`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-email" className={ui.label}>
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4E5D53]" aria-hidden="true" />
                <input
                  id="signup-email"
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
              <label htmlFor="signup-phone" className={ui.label}>
                Phone <span className="text-xs font-normal text-[#4E5D53]">(optional, kept private)</span>
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4E5D53]" aria-hidden="true" />
                <input
                  id="signup-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone number"
                  className={`${ui.input} pl-10`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="signup-password" className={ui.label}>
                Password
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4E5D53]" aria-hidden="true" />
                <input
                  id="signup-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={`${ui.input} pl-10`}
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className={`${ui.btnPrimary} w-full`}>
              {submitting ? 'Creating account...' : 'Sign up'}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-[#4E5D53]">
          Already have an account?{' '}
          <Link to="/auth/login" className="font-semibold text-[#1B4D3E] hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
