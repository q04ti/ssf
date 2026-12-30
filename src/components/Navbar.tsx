import { t } from '../lib/i18n';
import { Building2, CirclePlus, Compass, LayoutDashboard, Download, LogOut, Search, Settings, Shield } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { openCommandSearch } from '../lib/commandSearch';
import { promptInstall, useInstall } from '../lib/pwa';
import { unitIntentProps } from '../lib/prefetch';
import { ui } from '../lib/ui';
import { Avatar } from './Avatar';
import { useConfirm } from './ConfirmDialog';
import { NavAuthSkeleton } from './Skeletons';
import { SiteLogo } from './SiteLogo';
import { AppearanceToggle } from './AppearanceToggle';

export function Navbar() {
  const { user, loading: authLoading, memberships, activeUnit, hasUnit, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { canInstall } = useInstall();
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

  const { pathname } = useLocation();
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const focusToggle = () => {
      const toggles = document.querySelectorAll<HTMLElement>('[data-nav-toggle]');
      Array.from(toggles).find((t) => t.offsetParent !== null)?.focus();
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        focusToggle();
      }
    };
    const handlePointer = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('pointerdown', handlePointer);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('pointerdown', handlePointer);
    };
  }, [open]);

  const confirm = useConfirm();

  const handleSignOut = async () => {
    const ok = await confirm({
      title: 'Log out?',
      message: 'Logging out signs you out of this unit hub. You can log back in any time.',
      confirmLabel: t('Log out'),
      cancelLabel: t('Cancel'),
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

  const tileClass = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-[72px] min-w-0 flex-col items-start justify-between gap-2 rounded-xl p-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green focus-visible:ring-offset-2 ${
      isActive ? 'bg-ssf-green-tint text-ssf-green' : 'bg-ssf-subtle text-ssf-ink hover:bg-ssf-green-tint'
    }`;
  const quietClass =
    'inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2 text-sm font-medium text-ssf-muted transition-colors hover:text-ssf-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green';

  const menuToggle = (
    <button
      type="button"
      data-nav-toggle
      aria-label="Toggle navigation menu"
      aria-expanded={open}
      aria-controls="nav-menu-panel"
      onClick={() => setOpen((v) => !v)}
      className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ssf-ink transition-colors hover:bg-ssf-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
    >
      <span className="relative block h-5 w-5" aria-hidden="true">
        <span className={`absolute left-0 top-[4px] h-0.5 w-5 rounded-full bg-current transition-transform duration-200 motion-reduce:transition-none ${open ? 'translate-y-[5px] rotate-45' : ''}`} />
        <span className={`absolute left-0 top-[9px] h-0.5 w-5 rounded-full bg-current transition-opacity duration-200 motion-reduce:transition-none ${open ? 'opacity-0' : ''}`} />
        <span className={`absolute left-0 top-[14px] h-0.5 w-5 rounded-full bg-current transition-transform duration-200 motion-reduce:transition-none ${open ? '-translate-y-[5px] -rotate-45' : ''}`} />
      </span>
    </button>
  );

  return (
    <header ref={headerRef} className={`no-print sticky top-0 z-40 transition-transform duration-300 ease-out has-[:focus-visible]:translate-y-0 motion-reduce:transition-none ${
        hidden && !open ? '-translate-y-full' : 'translate-y-0'
      } ${open ? 'bg-ssf-card' : scrolled ? 'ssf-nav-scrolled bg-white/90 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-gradient-to-b after:from-white/90 after:to-white/0' : ''}`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to={brandHref} className="flex items-center gap-3 drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]" aria-label="SSF Unit Hub home">
          <SiteLogo size="sm" />
          <span className="hidden text-sm font-medium text-ssf-muted sm:block">{t('Unit Hub')}</span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Main navigation" className="hidden items-center gap-5 md:flex">
          {!inUnitMemberMode && (
            <>
              <NavLink to="/" end className={navLinkClass}>
                {t('Find Units')}
              </NavLink>
            </>
          )}
          {user ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                {t('My Dashboard')}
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
                  {t('Committee Panel')}
                </Link>
              )}

              {user.is_platform_admin && (
                <Link to="/admin" className={ui.btnSecondary}>
                  <Shield className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  {t('Platform Admin')}
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-[44px] items-center px-2 text-sm font-medium text-ssf-muted hover:text-ssf-ink"
              >
                {t('Log out')}
              </button>
            </>
          ) : authLoading ? (
            <NavAuthSkeleton />
          ) : (
            <div className="flex items-center gap-2.5">
              <Link to="/auth/login" className={ui.btnSecondary}>
                {t('Log in')}
              </Link>
              <Link to="/auth/signup" className={ui.btnPrimary}>
                Join / Sign up
              </Link>
            </div>
          )}
          <button
            type="button"
            aria-label={t('Search')}
            aria-haspopup="dialog"
            onClick={openCommandSearch}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ssf-ink drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
          {menuToggle}
        </nav>

        {/* Mobile search and menu buttons */}
        <div className="flex items-center md:hidden">
          <button
            type="button"
            aria-label={t('Search')}
            aria-haspopup="dialog"
            onClick={openCommandSearch}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ssf-ink drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>
          {menuToggle}
        </div>
      </div>

      {open && (
        <div className="pointer-events-none absolute inset-x-0 top-full">
          <div className="mx-auto max-w-6xl px-3 pb-3 md:px-4">
            <nav
              id="nav-menu-panel"
              aria-label={t('Menu')}
              className="nav-panel-in pointer-events-auto max-h-[calc(100dvh-5rem)] w-full overflow-y-auto rounded-2xl border border-ssf-border bg-white p-4 shadow-[0_12px_32px_-12px_rgba(17,24,39,0.22)] md:ml-auto md:w-[22rem]"
            >
              {user ? (
                <div className="flex min-w-0 items-center gap-3 pb-4">
                  <Avatar name={user.full_name} className="!h-11 !w-11 !text-sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ssf-ink">{user.full_name}</p>
                    {inUnitMemberMode && activeUnit && (
                      <p className="truncate text-xs text-ssf-muted">{activeUnit.name}</p>
                    )}
                  </div>
                </div>
              ) : authLoading ? (
                <div className="pb-4">
                  <NavAuthSkeleton stacked />
                </div>
              ) : (
                <div className="pb-4">
                  <p className="pb-3 text-sm text-ssf-muted">{t('Log in to join programs and earn points.')}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/auth/login" className={ui.btnSecondary}>
                      {t('Log in')}
                    </Link>
                    <Link to="/auth/signup" className={ui.btnPrimary}>
                      {t('Sign up')}
                    </Link>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {!inUnitMemberMode && (
                  <NavLink to="/" end className={tileClass}>
                    <Compass className="h-5 w-5" aria-hidden="true" />
                    <span className="w-full truncate">{t('Find Units')}</span>
                  </NavLink>
                )}
                <NavLink to="/create-unit" className={tileClass}>
                  <CirclePlus className="h-5 w-5" aria-hidden="true" />
                  <span className="w-full truncate">{t('Create a Unit')}</span>
                </NavLink>
                {user && (
                  <NavLink to="/dashboard" className={tileClass}>
                    <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
                    <span className="w-full truncate">{t('My Dashboard')}</span>
                  </NavLink>
                )}
                {user && inUnitMemberMode && activeUnit && activeUnit.status === 'approved' && (
                  <NavLink to={`/u/${activeUnit.slug}`} className={tileClass} {...unitIntentProps(activeUnit.slug)}>
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                    <span className="w-full truncate">{activeUnit.name}</span>
                  </NavLink>
                )}
                {user && adminUnits.length === 1 && (
                  <NavLink to={`/u/${adminUnits[0].slug}/admin`} className={tileClass}>
                    <Settings className="h-5 w-5" aria-hidden="true" />
                    <span className="w-full truncate">{t('Committee Panel')}</span>
                  </NavLink>
                )}
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => {
                    setOpen(false);
                    openCommandSearch();
                  }}
                  className={tileClass({ isActive: false })}
                >
                  <Search className="h-5 w-5" aria-hidden="true" />
                  <span className="w-full truncate">{t('Search')}</span>
                </button>
                {canInstall && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      void promptInstall();
                    }}
                    className={tileClass({ isActive: false })}
                  >
                    <Download className="h-5 w-5" aria-hidden="true" />
                    <span className="w-full truncate">{t('Install app')}</span>
                  </button>
                )}
              </div>

              <AppearanceToggle />

              {user && (
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-ssf-divider pt-3">
                  {user.is_platform_admin ? (
                    <Link to="/admin" className={quietClass}>
                      <Shield className="h-4 w-4" aria-hidden="true" />
                      {t('Platform Admin')}
                    </Link>
                  ) : (
                    <span />
                  )}
                  <button type="button" onClick={handleSignOut} className={quietClass}>
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {t('Log out')}
                  </button>
                </div>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
