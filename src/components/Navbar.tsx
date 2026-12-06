import { ChevronDown, Menu, Settings, Shield, User, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ui } from '../lib/ui';

export function Navbar() {
  const { user, memberships, activeUnit, hasUnit, signOut } = useAuth();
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
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCommitteeMenuOpen(false);
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSignOut = async () => {
    await signOut();
    setOpen(false);
    setCommitteeMenuOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-[44px] items-center border-b-2 px-1 text-sm transition-colors ${
      isActive
        ? 'border-ssf-orange font-semibold text-ssf-ink'
        : 'border-transparent font-medium text-ssf-muted hover:text-ssf-ink'
    }`;

  const inUnitMemberMode = Boolean(user && hasUnit && activeUnit);
  const brandHref = inUnitMemberMode ? '/dashboard' : '/';

  return (
    <header className="no-print sticky top-0 z-40 bg-[#FBEBD8]/90 shadow-[0_8px_24px_-16px_rgba(122,74,12,0.5)] backdrop-blur">
      <div className="ssf-stripe" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to={brandHref} className="flex items-center gap-3 text-ssf-ink">
          <span className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ssf-green text-xs font-bold tracking-wide text-white ring-2 ring-ssf-amber ring-offset-2 ring-offset-ssf-cream">
            SSF
          </span>
          <div className="leading-tight">
            <span className="font-display block text-base font-bold tracking-tight text-ssf-ink">
              SSF Unit Hub
            </span>
            <span className="block text-[11px] font-medium text-ssf-muted">
              Sunni Students Federation, Kerala
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-5 md:flex">
          {!inUnitMemberMode && (
            <>
              <NavLink to="/" end className={navLinkClass}>
                Find Units
              </NavLink>
              <NavLink to="/create-unit" className={navLinkClass}>
                Create a Unit
              </NavLink>
            </>
          )}
          {user ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                My Dashboard
              </NavLink>

              {inUnitMemberMode && activeUnit && activeUnit.status === 'approved' && (
                <NavLink to={`/u/${activeUnit.slug}`} className={navLinkClass}>
                  {activeUnit.name}
                </NavLink>
              )}

              {adminUnits.length === 1 && (
                <Link
                  to={`/u/${adminUnits[0].slug}/admin`}
                  className={`${ui.btnPrimary} text-xs sm:text-sm`}
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  Committee Panel
                </Link>
              )}

              {adminUnits.length > 1 && (
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setCommitteeMenuOpen((v) => !v)}
                    aria-expanded={committeeMenuOpen}
                    aria-haspopup="menu"
                    className={`${ui.btnPrimary} text-xs sm:text-sm`}
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    Committee Panel
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {committeeMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-56 rounded-[16px] border border-ssf-border bg-ssf-card py-1.5 shadow-[0_12px_32px_rgba(17,26,20,0.1)]"
                    >
                      <p className="px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ssf-muted">
                        Your Units
                      </p>
                      {adminUnits.map((unit) => (
                        <Link
                          key={unit.id}
                          role="menuitem"
                          to={`/u/${unit.slug}/admin`}
                          onClick={() => setCommitteeMenuOpen(false)}
                          className="block px-3.5 py-2.5 text-sm font-medium text-ssf-ink hover:bg-ssf-subtle hover:text-ssf-green"
                        >
                          {unit.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {user.is_platform_admin && (
                <Link to="/admin" className={ui.btnSecondary}>
                  <Shield className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  Platform Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-[44px] items-center px-2 text-sm font-medium text-ssf-muted hover:text-ssf-ink"
              >
                Log out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link to="/auth/login" className={ui.btnSecondary}>
                Log in
              </Link>
              <Link to="/auth/signup" className={ui.btnPrimary}>
                Join / Sign up
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          aria-label="Toggle navigation menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] border border-ssf-border bg-ssf-card text-ssf-ink md:hidden"
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <nav aria-label="Mobile navigation" className="border-t border-ssf-divider bg-ssf-card px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {!inUnitMemberMode && (
              <>
                <Link
                  to="/"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center rounded-[12px] px-3 py-2 text-sm font-medium text-ssf-ink hover:bg-ssf-subtle"
                >
                  Find Units
                </Link>
                <Link
                  to="/create-unit"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center rounded-[12px] border border-ssf-border bg-ssf-card px-3 py-2 text-sm font-semibold text-ssf-green"
                >
                  Create a Unit
                </Link>
              </>
            )}
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center gap-2 rounded-[12px] px-3 py-2 text-sm font-medium text-ssf-ink hover:bg-ssf-subtle"
                >
                  <User className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  My Dashboard ({user.full_name.split(' ')[0]})
                </Link>

                {inUnitMemberMode && activeUnit && activeUnit.status === 'approved' && (
                  <Link
                    to={`/u/${activeUnit.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex min-h-[44px] items-center rounded-[12px] px-3 py-2 text-sm font-medium text-ssf-ink hover:bg-ssf-subtle"
                  >
                    {activeUnit.name}
                  </Link>
                )}

                {adminUnits.length === 1 && (
                  <Link
                    to={`/u/${adminUnits[0].slug}/admin`}
                    onClick={() => setOpen(false)}
                    className={`${ui.btnPrimary} w-full justify-start`}
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    Committee Panel
                  </Link>
                )}

                {adminUnits.length > 1 && (
                  <div className="rounded-[12px] border border-ssf-border bg-ssf-card p-2.5">
                    <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-ssf-muted">
                      Committee Panel
                    </p>
                    {adminUnits.map((unit) => (
                      <Link
                        key={unit.id}
                        to={`/u/${unit.slug}/admin`}
                        onClick={() => setOpen(false)}
                        className="flex min-h-[44px] items-center rounded-lg px-2.5 py-2 text-sm font-semibold text-ssf-green hover:bg-ssf-subtle"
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
                    className={`${ui.btnSecondary} w-full justify-start`}
                  >
                    <Shield className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                    Platform Admin
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex min-h-[44px] items-center rounded-[12px] border border-ssf-border bg-ssf-card px-3.5 py-2 text-left text-sm font-medium text-ssf-muted"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="mt-1 grid grid-cols-2 gap-2">
                <Link to="/auth/login" onClick={() => setOpen(false)} className={ui.btnSecondary}>
                  Log in
                </Link>
                <Link to="/auth/signup" onClick={() => setOpen(false)} className={ui.btnPrimary}>
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
