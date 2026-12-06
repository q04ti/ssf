import { ChevronDown, Menu, Settings, Shield, Sparkles, User, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#E3E7DF] bg-[#F7F5EF]/95 backdrop-blur">
      {api.isDemoMode && (
        <div className="bg-[#0F3D2E] px-3 py-1.5 text-center text-xs font-medium text-[#F7F5EF]">
          Local Demo Mode active (pre-seeded with Karimbam Unit). Add Supabase keys in <code>.env</code> for live cloud DB.
        </div>
      )}
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
        <Link to="/" className="flex items-center gap-3 text-[#0F3D2E]">
          <LogoMotif className="h-9 w-9 shrink-0" />
          <div className="leading-tight">
            <span className="font-display block text-lg font-bold tracking-tight text-[#0F3D2E]">
              SSF Unit Hub
            </span>
            <span className="block text-[11px] font-medium text-[#4A5D52]">Kerala Units Platform</span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-2.5 md:flex">
          <Link
            to="/"
            className="rounded-full px-3.5 py-2 text-sm font-medium text-[#14261C] transition hover:bg-[#DCE8D5]/60"
          >
            Find Units
          </Link>
          <Link
            to="/create-unit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#DCE8D5] px-3.5 py-2 text-sm font-semibold text-[#0F3D2E] transition hover:bg-[#A8C3A0]/60"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#1B6B4A]" />
            Create a Unit
          </Link>
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-[#14261C] transition hover:bg-[#DCE8D5]/60"
              >
                <User className="h-4 w-4 text-[#1B6B4A]" />
                My Dashboard
              </Link>

              {adminUnits.length === 1 && (
                <Link
                  to={`/u/${adminUnits[0].slug}/admin`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0F3D2E] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1B6B4A]"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Committee Panel
                </Link>
              )}

              {adminUnits.length > 1 && (
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setCommitteeMenuOpen((v) => !v)}
                    aria-expanded={committeeMenuOpen}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0F3D2E] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1B6B4A]"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Committee Panel
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  {committeeMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E3E7DF] bg-white py-2 shadow-[0_10px_28px_rgba(15,61,46,0.08)]">
                      <p className="px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#4A5D52]">
                        Your Units
                      </p>
                      {adminUnits.map((unit) => (
                        <Link
                          key={unit.id}
                          to={`/u/${unit.slug}/admin`}
                          onClick={() => setCommitteeMenuOpen(false)}
                          className="block px-3.5 py-2 text-sm font-medium text-[#14261C] hover:bg-[#DCE8D5]/50 hover:text-[#0F3D2E]"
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
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0F3D2E] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#1B6B4A]"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Platform Admin
                </Link>
              )}
              <button
                onClick={handleSignOut}
                className="rounded-full px-3.5 py-2 text-sm font-medium text-[#4A5D52] transition hover:bg-[#DCE8D5]/50 hover:text-[#0F3D2E]"
              >
                Log out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/auth/login"
                className="rounded-full px-3.5 py-2 text-sm font-medium text-[#14261C] transition hover:bg-[#DCE8D5]/60"
              >
                Log in
              </Link>
              <Link
                to="/auth/signup"
                className="rounded-full bg-[#0F3D2E] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1B6B4A]"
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
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E3E7DF] bg-white text-[#0F3D2E] md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="border-t border-[#E3E7DF] bg-[#F7F5EF] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <Link
              to="/"
              onClick={() => setOpen(false)}
              className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#14261C] hover:bg-[#DCE8D5]/50"
            >
              Find Units
            </Link>
            <Link
              to="/create-unit"
              onClick={() => setOpen(false)}
              className="rounded-xl bg-[#DCE8D5] px-3.5 py-2.5 text-sm font-semibold text-[#0F3D2E]"
            >
              Create a Unit
            </Link>
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#14261C] hover:bg-[#DCE8D5]/50"
                >
                  My Dashboard ({user.full_name.split(' ')[0]})
                </Link>

                {adminUnits.length === 1 && (
                  <Link
                    to={`/u/${adminUnits[0].slug}/admin`}
                    onClick={() => setOpen(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F3D2E] px-3.5 py-2.5 text-sm font-semibold text-white"
                  >
                    <Settings className="h-4 w-4" />
                    Committee Panel
                  </Link>
                )}

                {adminUnits.length > 1 && (
                  <div className="rounded-2xl border border-[#C8D8BF] bg-[#DCE8D5]/60 p-2.5">
                    <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0F3D2E]">
                      Committee Panel
                    </p>
                    {adminUnits.map((unit) => (
                      <Link
                        key={unit.id}
                        to={`/u/${unit.slug}/admin`}
                        onClick={() => setOpen(false)}
                        className="block rounded-xl px-2.5 py-2 text-sm font-semibold text-[#0F3D2E] hover:bg-white/70"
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
                    className="rounded-xl bg-[#0F3D2E] px-3.5 py-2.5 text-sm font-semibold text-white"
                  >
                    Platform Admin
                  </Link>
                )}
                <button
                  onClick={handleSignOut}
                  className="rounded-xl border border-[#E3E7DF] bg-white px-3.5 py-2.5 text-left text-sm font-medium text-[#4A5D52]"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="mt-1 grid grid-cols-2 gap-2">
                <Link
                  to="/auth/login"
                  onClick={() => setOpen(false)}
                  className="rounded-full border border-[#E3E7DF] bg-white px-3 py-2.5 text-center text-sm font-medium text-[#14261C]"
                >
                  Log in
                </Link>
                <Link
                  to="/auth/signup"
                  onClick={() => setOpen(false)}
                  className="rounded-full bg-[#0F3D2E] px-3 py-2.5 text-center text-sm font-semibold text-white"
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
