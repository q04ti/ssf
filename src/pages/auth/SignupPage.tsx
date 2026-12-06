import { KeyRound, Mail, Phone, User } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ui } from '../../lib/ui';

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
    <main className="mx-auto max-w-md px-4 py-12">
      <div className={`${ui.panel} p-6 sm:p-8`}>
        <h1 className="font-display text-2xl font-extrabold text-[#111A14]">Create your account</h1>
        <p className="mt-1.5 text-sm text-[#4E5D53]">
          Join your local SSF unit, RSVP in one tap, and earn points and badges.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-[10px] border border-[#E5C9C5] bg-white px-4 py-3 text-sm text-[#992B2B]">
            {error}
          </div>
        )}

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
                placeholder="e.g. Muhammed Bilal"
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
                placeholder="you@example.com"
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
                placeholder="+91 98..."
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
