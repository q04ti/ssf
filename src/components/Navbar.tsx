import { Menu, Search, Settings, Shield, User, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { openCommandSearch } from '../lib/commandSearch';
import { unitIntentProps } from '../lib/prefetch';
import { ui } from '../lib/ui';
import { useConfirm } from './ConfirmDialog';
import { NavAuthSkeleton } from './Skeletons';
import { SiteLogo } from './SiteLogo';

export function Navbar() {
  const { user, loading: authLoading, memberships, activeUnit, hasUnit, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(window.scrollY > 8);
  const headerRef = useRef<HTMLElement | null>(null);

  // Publish how much of the viewport top the navbar currently covers, so sticky
  // elements below it (unit tabs on phones) can follow it in and out.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () => {
      const covered = hidden && !open ? 0 : el.offsetHeight;
      root.style.setProperty('--nav-offset', `${covered}px`);
      root.style.setProperty('--nav-h', `${el.offsetHeight}px`);
    };
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hidden, open]);

  useEffect(() => {
    return () => {
      document.documentElement.style.removeProperty('--nav-offset');
      document.documentElement.style.removeProperty('--nav-h');
    };
  }, []);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = Math.max(window.scrollY, 0);
      const dy = y - lastY;
      setScrolled(y > 8);
      if (y <= 8) {
        setHidden(false);
        lastY = y;
      } else if (Math.abs(dy) >= 6) {
        setHidden(dy > 0 && y > 80);
        lastY = y;
      }
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const adminUnits = useMemo(
    () =>
      memberships
        .filter((m) => m.role === 'admin' && m.status === 'approved' && Boolean(m.unit))
        .map((m) => m.unit),
    [memberships]
  );

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const confirm = useConfirm();

  const handleSignOut = async () => {
    const ok = await confirm({
      title: 'Log out?',
      message: 'Logging out signs you out of this unit hub. You can log back in any time.',
      confirmLabel: 'Log out',
      cancelLabel: 'Cancel',
      variant: 'default',
    });
    if (!ok) return;
    await signOut();
    setOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-[44px] items-center border-b-2 px-1 text-sm transition-colors ${
      isActive
        ? 'border-ssf-green font-semibold text-ssf-ink'
        : 'border-transparent font-medium text-ssf-muted hover:text-ssf-ink'
    }`;

  const inUnitMemberMode = Boolean(user && hasUnit && activeUnit);
  const brandHref = inUnitMemberMode ? '/dashboard' : '/';

  return (
    <header ref={headerRef} className={`no-print sticky top-0 z-40 transition-transform duration-300 ease-out has-[:focus-visible]:translate-y-0 motion-reduce:transition-none ${
        hidden && !open ? '-translate-y-full' : 'translate-y-0'
      } ${open ? 'bg-ssf-card' : scrolled ? 'bg-white/90 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-gradient-to-b after:from-white/90 after:to-white/0' : ''}`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to={brandHref} className="flex items-center gap-3 drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]" aria-label="SSF Unit Hub home">
          <SiteLogo size="sm" />
          <span className="hidden text-sm font-medium text-ssf-muted sm:block">Unit Hub</span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-5 md:flex">
          {!inUnitMemberMode && (
            <>
              <NavLink to="/" end className={navLinkClass}>
                Find Units
              </NavLink>
            </>
          )}
          {user ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                My Dashboard
              </NavLink>

              {inUnitMemberMode && activeUnit && activeUnit.status === 'approved' && (
                <NavLink to={`/u/${activeUnit.slug}`} className={navLinkClass} {...unitIntentProps(activeUnit.slug)}>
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
          ) : authLoading ? (
            <NavAuthSkeleton />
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
          <button
            type="button"
            aria-label="Search"
            aria-haspopup="dialog"
            onClick={openCommandSearch}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ssf-ink drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ssf-ink drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </nav>

        {/* Mobile search and menu buttons */}
        <div className="flex items-center md:hidden">
          <button
            type="button"
            aria-label="Search"
            aria-haspopup="dialog"
            onClick={openCommandSearch}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ssf-ink drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ssf-ink drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Desktop menu */}
      {open && (
        <nav aria-label="Desktop menu" className="absolute inset-x-0 top-full hidden max-h-[80vh] overflow-y-auto border-b border-ssf-border bg-ssf-card px-4 pb-4 pt-1 shadow-[0_12px_16px_-8px_rgba(0,0,0,0.12)] md:block">
          <div className="mx-auto flex max-w-6xl flex-col gap-2">
            <Link
              to="/create-unit"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl border border-ssf-border bg-ssf-card px-3 py-2 text-sm font-semibold text-ssf-green"
            >
              Create a Unit
            </Link>
          </div>
        </nav>
      )}

      {/* Mobile drawer */}
      {open && (
        <nav aria-label="Mobile navigation" className="absolute inset-x-0 top-full max-h-[80vh] overflow-y-auto border-b border-ssf-border bg-ssf-card px-4 pb-4 pt-1 shadow-[0_12px_16px_-8px_rgba(0,0,0,0.12)] md:hidden">
          <div className="flex flex-col gap-2">
            {!inUnitMemberMode && (
              <>
                <Link
                  to="/"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center rounded-xl px-3 py-2 text-sm font-medium text-ssf-ink hover:bg-ssf-subtle"
                >
                  Find Units
                </Link>
                <Link
                  to="/create-unit"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center rounded-xl border border-ssf-border bg-ssf-card px-3 py-2 text-sm font-semibold text-ssf-green"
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
                  className="flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ssf-ink hover:bg-ssf-subtle"
                >
                  <User className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  My Dashboard ({user.full_name.split(' ')[0]})
                </Link>

                {inUnitMemberMode && activeUnit && activeUnit.status === 'approved' && (
                  <Link
                    to={`/u/${activeUnit.slug}`}
                    {...unitIntentProps(activeUnit.slug)}
                    onClick={() => setOpen(false)}
                    className="flex min-h-[44px] items-center rounded-xl px-3 py-2 text-sm font-medium text-ssf-ink hover:bg-ssf-subtle"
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
                  className="flex min-h-[44px] items-center rounded-xl border border-ssf-border bg-ssf-card px-3.5 py-2 text-left text-sm font-medium text-ssf-muted"
                >
                  Log out
                </button>
              </>
            ) : authLoading ? (
              <NavAuthSkeleton stacked />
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
