import { ChevronDown, Menu, Settings, Shield, Sparkles, User, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export function Navbar() {
  const { user, memberships, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [committeeMenuOpen, setCommitteeMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const adminUnits = useMemo(
    () =>
      memberships
        .filter((m) => m.role === 'admin' && m.status === 'approved' && Boolean(m.unit))
        .map((m) => m.unit),
    [memberships]
  );

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCommitteeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    setOpen(false);
    setCommitteeMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      {api.isDemoMode && (
        <div className="bg-emerald-700 px-3 py-1 text-center text-xs font-medium text-white">
          Local Demo Mode active (pre-seeded with Karimbam Unit). Add Supabase keys in <code>.env</code> for live cloud DB.
        </div>
      )}
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5 font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-sm font-extrabold text-white shadow-sm">
            SSF
          </span>
          <div className="leading-tight">
            <span className="block text-base tracking-tight">SSF Unit Hub</span>
            <span className="block text-[11px] font-medium text-slate-500">Kerala Units Platform</span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-3 md:flex">
          <Link to="/" className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
            Find Units
          </Link>
          <Link
            to="/create-unit"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <Sparkles className="h-4 w-4" />
            Create a Unit
          </Link>
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <User className="h-4 w-4" />
                My Dashboard
              </Link>

              {adminUnits.length === 1 && (
                <Link
                  to={`/u/${adminUnits[0].slug}/admin`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                >
                  <Settings className="h-4 w-4" />
                  Committee Panel
                </Link>
              )}

              {adminUnits.length > 1 && (
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setCommitteeMenuOpen((v) => !v)}
                    aria-expanded={committeeMenuOpen}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                  >
                    <Settings className="h-4 w-4" />
                    Committee Panel
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  {committeeMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
                      <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Your Units
                      </p>
                      {adminUnits.map((unit) => (
                        <Link
                          key={unit.id}
                          to={`/u/${unit.slug}/admin`}
                          onClick={() => setCommitteeMenuOpen(false)}
                          className="block px-3 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                        >
                          {unit.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {user.is_platform_admin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
                >
                  <Shield className="h-4 w-4" />
                  Platform Admin
                </Link>
              )}
              <button
                onClick={handleSignOut}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Log out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/auth/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Log in
              </Link>
              <Link
                to="/auth/signup"
                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
              >
                Join / Sign up
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            <Link
              to="/"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Find Units
            </Link>
            <Link
              to="/create-unit"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700"
            >
              Create a Unit
            </Link>
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  My Dashboard ({user.full_name.split(' ')[0]})
                </Link>

                {adminUnits.length === 1 && (
                  <Link
                    to={`/u/${adminUnits[0].slug}/admin`}
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white"
                  >
                    <Settings className="h-4 w-4" />
                    Committee Panel
                  </Link>
                )}

                {adminUnits.length > 1 && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-2">
                    <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                      Committee Panel
                    </p>
                    {adminUnits.map((unit) => (
                      <Link
                        key={unit.id}
                        to={`/u/${unit.slug}/admin`}
                        onClick={() => setOpen(false)}
                        className="block rounded-lg px-2 py-1.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
                      >
                        {unit.name}
                      </Link>
                    ))}
                  </div>
                )}

                {user.is_platform_admin && (
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white"
                  >
                    Platform Admin
                  </Link>
                )}
                <button
                  onClick={handleSignOut}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-left text-sm font-medium text-slate-600"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="mt-1 grid grid-cols-2 gap-2">
                <Link
                  to="/auth/login"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-center text-sm font-medium text-slate-700"
                >
                  Log in
                </Link>
                <Link
                  to="/auth/signup"
                  onClick={() => setOpen(false)}
                  className="rounded-lg bg-emerald-600 px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
