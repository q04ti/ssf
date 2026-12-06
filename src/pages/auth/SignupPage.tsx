import { ArrowRight, KeyRound, Mail, Phone, User } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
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
      await signUp(email, password, fullName, phone);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-[20px] border border-[#D6DFC8] bg-white p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[#245330]">Create your account</h1>
        <p className="mt-1.5 text-sm text-[#465F4C]">
          Join your local SSF unit, RSVP in one tap, and earn points &amp; badges.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-[#DFC896] bg-[#F5ECD7] px-3.5 py-2.5 text-sm text-[#9B3B2B]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="signup-name" className="block text-sm font-medium text-[#1B3B24]">
              Full Name
            </label>
            <div className="relative mt-1">
              <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#465F4C]" />
              <input
                id="signup-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Muhammed Bilal"
                className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] py-2.5 pl-10 pr-3 text-sm text-[#1B3B24] outline-none focus:border-[#356E3E] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-sm font-medium text-[#1B3B24]">
              Email
            </label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#465F4C]" />
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] py-2.5 pl-10 pr-3 text-sm text-[#1B3B24] outline-none focus:border-[#356E3E] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-phone" className="block text-sm font-medium text-[#1B3B24]">
              Phone <span className="text-xs font-normal text-[#465F4C]">(optional, kept private)</span>
            </label>
            <div className="relative mt-1">
              <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#465F4C]" />
              <input
                id="signup-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98..."
                className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] py-2.5 pl-10 pr-3 text-sm text-[#1B3B24] outline-none focus:border-[#356E3E] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-sm font-medium text-[#1B3B24]">
              Password
            </label>
            <div className="relative mt-1">
              <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#465F4C]" />
              <input
                id="signup-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-[#D6DFC8] bg-[#ECF1E2] py-2.5 pl-10 pr-3 text-sm text-[#1B3B24] outline-none focus:border-[#356E3E] focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#245330] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#356E3E] disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Sign up'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#465F4C]">
          Already have an account?{' '}
          <Link to="/auth/login" className="font-semibold text-[#356E3E] hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
