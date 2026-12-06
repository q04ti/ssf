import { ChevronDown, Menu, Settings, Shield, User, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { LogoMotif } from './AbstractArt';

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

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-[44px] items-center px-1 text-sm font-medium transition duration-150 ease-out border-b-2 ${
      isActive
        ? 'border-[#245330] font-semibold text-[#245330]'
        : 'border-transparent text-[#465F4C] hover:text-[#14261B]'
    }`;

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 shadow-[0_1px_3px_rgba(20,40,25,0.06),0_4px_12px_rgba(20,40,25,0.04)] backdrop-blur">
      {api.isDemoMode && (
        <div className="bg-[#245330] px-3 py-1.5 text-center text-xs font-medium text-white">
          Local Demo Mode active (pre-seeded with Karimbam Unit). Add Supabase keys in <code>.env</code> for live cloud DB.
        </div>
      )}
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-3 text-[#14261B]">
          <LogoMotif className="h-9 w-9 shrink-0" />
          <div className="leading-tight">
            <span className="font-display block text-lg font-extrabold tracking-tight text-[#14261B]">
              SSF Unit Hub
            </span>
            <span className="block text-[11px] font-medium text-[#465F4C]">Kerala Units Platform</span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-5 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Find Units
          </NavLink>
          <NavLink to="/create-unit" className={navLinkClass}>
            Create a Unit
          </NavLink>
          {user ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                My Dashboard
              </NavLink>

              {adminUnits.length === 1 && (
                <Link
                  to={`/u/${adminUnits[0].slug}/admin`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#245330] px-4 py-2 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125]"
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
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#245330] px-4 py-2 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125]"
                  >
                    <Settings className="h-4 w-4" />
                    Committee Panel
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  {committeeMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-[12px] border border-[#D6DFC8] bg-white py-2 shadow-[0_16px_40px_rgba(20,40,25,0.12)]">
                      <p className="px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#465F4C]">
                        Your Units
                      </p>
                      {adminUnits.map((unit) => (
                        <Link
                          key={unit.id}
                          to={`/u/${unit.slug}/admin`}
                          onClick={() => setCommitteeMenuOpen(false)}
                          className="block px-3.5 py-2.5 text-sm font-medium text-[#14261B] transition hover:bg-[#F5F8F4] hover:text-[#245330]"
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
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2 text-sm font-semibold text-[#14261B] transition duration-150 ease-out hover:border-[#245330]"
                >
                  <Shield className="h-4 w-4 text-[#245330]" />
                  Platform Admin
                </Link>
              )}
              <button
                onClick={handleSignOut}
                className="inline-flex min-h-[44px] items-center px-2 text-sm font-medium text-[#465F4C] transition hover:text-[#14261B]"
              >
                Log out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/auth/login"
                className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-sm font-semibold text-[#14261B] transition duration-150 ease-out hover:border-[#245330]"
              >
                Log in
              </Link>
              <Link
                to="/auth/signup"
                className="inline-flex min-h-[44px] items-center rounded-[12px] bg-[#245330] px-4 py-2 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125]"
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
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-[#D6DFC8] bg-white text-[#14261B] md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="border-t border-[#E5EAE6] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <Link
              to="/"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-[12px] px-3 py-2 text-sm font-medium text-[#14261B] hover:bg-[#F5F8F4]"
            >
              Find Units
            </Link>
            <Link
              to="/create-unit"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-[12px] border border-[#D6DFC8] bg-white px-3 py-2 text-sm font-semibold text-[#245330]"
            >
              Create a Unit
            </Link>
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center gap-2 rounded-[12px] px-3 py-2 text-sm font-medium text-[#14261B] hover:bg-[#F5F8F4]"
                >
                  <User className="h-4 w-4 text-[#356E3E]" />
                  My Dashboard ({user.full_name.split(' ')[0]})
                </Link>

                {adminUnits.length === 1 && (
                  <Link
                    to={`/u/${adminUnits[0].slug}/admin`}
                    onClick={() => setOpen(false)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[#245330] px-3.5 py-2 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)]"
                  >
                    <Settings className="h-4 w-4" />
                    Committee Panel
                  </Link>
                )}

                {adminUnits.length > 1 && (
                  <div className="rounded-[12px] border border-[#D6DFC8] bg-white p-2.5">
                    <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-[#465F4C]">
                      Committee Panel
                    </p>
                    {adminUnits.map((unit) => (
                      <Link
                        key={unit.id}
                        to={`/u/${unit.slug}/admin`}
                        onClick={() => setOpen(false)}
                        className="flex min-h-[44px] items-center rounded-lg px-2.5 py-2 text-sm font-semibold text-[#245330] hover:bg-[#F5F8F4]"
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
                    className="flex min-h-[44px] items-center gap-2 rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2 text-sm font-semibold text-[#14261B]"
                  >
                    <Shield className="h-4 w-4 text-[#245330]" />
                    Platform Admin
                  </Link>
                )}
                <button
                  onClick={handleSignOut}
                  className="flex min-h-[44px] items-center rounded-[12px] border border-[#D6DFC8] bg-white px-3.5 py-2 text-left text-sm font-medium text-[#465F4C]"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="mt-1 grid grid-cols-2 gap-2">
                <Link
                  to="/auth/login"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-[12px] border border-[#D6DFC8] bg-white px-3 py-2 text-sm font-semibold text-[#14261B]"
                >
                  Log in
                </Link>
                <Link
                  to="/auth/signup"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-[12px] bg-[#245330] px-3 py-2 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)]"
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
