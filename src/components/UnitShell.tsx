import { t } from '../lib/i18n';
import {
  Award,
  BarChart3,
  Calendar,
  CalendarDays,
  Clock,
  FileText,
  Home,
  LayoutGrid,
  MapPin,
  Settings,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from './ConfirmDialog';
import { UnitDock } from './UnitDock';
import type { TabItem } from './UnitDock';
import { peekSwr } from '../hooks/useSwr';
import { getCircularsSeen, hasRecent, markCircularsSeen } from '../lib/recent';
import { unitKeys } from '../lib/unitQueries';
import { useSwipeTabs } from '../hooks/useSwipeTabs';
import { api } from '../lib/api';
import { invalidateUnitCache } from '../hooks/useUnit';
import { getUnitAccentStyle, unitThemeClass } from '../lib/theme';
import { useStatusBarTint } from '../lib/themeColor';
import { ui } from '../lib/ui';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { Circular, UnitSummary } from '../types';
import { HeroSurface } from './Assets';
import { CountUp } from './CountUp';
import { MoodBackground } from './unit/MoodBackground';
import { UNIT_TITLE_TRANSITION } from '../lib/viewTransition';
import { markUnitShellPainted } from '../lib/perfMarks';

const PullToRefresh = lazy(() => import('./PullToRefresh').then((m) => ({ default: m.PullToRefresh })));

interface UnitShellProps {
  unit: UnitSummary;
  children: React.ReactNode;
  /** Replaces the dock's tabs with [Home][Programs][action][More] (phones only). */
  dockAction?: React.ReactNode;
  /** Error line for dockAction, shown above the dock. */
  dockStatus?: string | null;
}

export function UnitShell({ unit, children, dockAction, dockStatus: dockActionStatus }: UnitShellProps) {
  const { user, activeUnit, hasUnit, isUnitAdmin, getMembershipForUnit, refreshAuth } = useAuth();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const location = useLocation();
  const sectionPath = location.pathname.slice(`/u/${unit.slug}`.length).split('/')[1] ?? '';
  const sectionTitles: Record<string, string> = {
    '': 'Home',
    programs: location.pathname.split('/').length > 4 ? 'Program details' : 'Programs',
    circulars: 'Circulars',
    calendar: 'Calendar',
    leaderboard: 'Leaderboard',
    members: 'Members',
    admin: 'Committee panel',
  };
  useDocumentTitle(`${sectionTitles[sectionPath] ?? 'Unit'} \u00b7 ${unit.name} | SSF Unit Hub`);
  const navRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const [atEnd, setAtEnd] = useState(true);
  const [atStart, setAtStart] = useState(true);
  const [stuck, setStuck] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinMsg, setJoinMsg] = useState<string | null>(null);

  const membership = getMembershipForUnit(unit.id);
  const admin = isUnitAdmin(unit.id);
  const inAnotherUnit = Boolean(user && hasUnit && activeUnit && activeUnit.id !== unit.id);

  const handleJoin = async () => {
    if (!user) {
      navigate(`/auth/login?next=/u/${unit.slug}`);
      return;
    }
    setJoining(true);
    setJoinMsg(null);
    try {
      await api.requestJoinUnit(unit.id);
      invalidateUnitCache();
      await refreshAuth();
      setJoinMsg('Join request sent. Your Unit Admin will review it shortly.');
    } catch (err) {
      setJoinMsg(err instanceof Error ? err.message : 'Could not send request.');
    } finally {
      setJoining(false);
    }
  };

  const handleLeave = async () => {
    const pending = membership?.status === 'pending';
    const ok = await confirm(
      pending
        ? {
            title: 'Cancel join request?',
            message: `Your pending request to join ${unit.name} will be withdrawn. You can send a new request later.`,
            confirmLabel: 'Cancel request',
            cancelLabel: 'Keep request',
          }
        : {
            title: `Leave ${unit.name}?`,
            message: `You will leave ${unit.name} and your RSVPs for upcoming programs in this unit will be removed. This cannot be undone.`,
            confirmLabel: 'Leave unit',
          },
    );
    if (!ok) return;
    setJoining(true);
    setJoinMsg(null);
    try {
      await api.leaveUnit(unit.id);
      invalidateUnitCache();
      await refreshAuth();
      setJoinMsg(membership?.status === 'pending' ? 'Join request cancelled.' : `You left ${unit.name}.`);
    } catch (err) {
      setJoinMsg(err instanceof Error ? err.message : 'Could not update unit membership.');
    } finally {
      setJoining(false);
    }
  };

  const updateEdge = () => {
    const el = navRef.current;
    if (el) {
      setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
      setAtStart(el.scrollLeft <= 4);
    }
  };

  useEffect(() => markUnitShellPainted(), [unit.id]);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const active = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (active) {
      el.scrollTo({
        left: active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2,
        behavior: 'smooth',
      });
    }
    updateEdge();
  }, [location.pathname]);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    updateEdge();
    const ro = new ResizeObserver(updateEdge);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const check = () => {
      const el = stickyRef.current;
      if (!el || window.innerWidth >= 640) {
        setStuck(false);
        return;
      }
      const offset = parseFloat(document.documentElement.style.getPropertyValue('--nav-offset')) || 0;
      setStuck(el.getBoundingClientRect().top <= offset + 1 && window.scrollY > 8);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, []);

  const navItems = [
    { to: `/u/${unit.slug}`, label: t('Home'), icon: Home, end: true },
    { to: `/u/${unit.slug}/programs`, label: t('Programs'), icon: Calendar, end: false },
    { to: `/u/${unit.slug}/circulars`, label: t('Circulars'), icon: FileText, end: false },
    { to: `/u/${unit.slug}/calendar`, label: t('Calendar'), icon: Calendar, end: false },
    { to: `/u/${unit.slug}/leaderboard`, label: t('Leaderboard'), icon: Trophy, end: false },
    { to: `/u/${unit.slug}/members`, label: t('Members'), icon: Users, end: false },
  ];

  // Reads the SWR store only (no request). Re-evaluated whenever the shell re-renders, e.g. on navigation.
  const hasNewCircular = hasRecent(peekSwr<Circular[]>(unitKeys.circulars(unit.id)), getCircularsSeen(unit.id));
  const onCircularsPage = sectionPath === 'circulars';
  // Visiting Circulars clears the dot (last-seen time kept per unit on this device).
  useEffect(() => {
    if (onCircularsPage) markCircularsSeen(unit.id);
  }, [onCircularsPage, unit.id, location.pathname]);

  // Board must stay last: UnitDock moves the last tab into More below 360px.
  // Phone dock: five primary tabs, Members and extras live in its More sheet.
  const tabItems: TabItem[] = [
    { ...navItems[0], icon: Home },
    { ...navItems[1], icon: LayoutGrid },
    { ...navItems[2], icon: FileText, hasNew: hasNewCircular },
    { ...navItems[3], icon: CalendarDays },
    { ...navItems[4], label: 'Board', icon: BarChart3 },
  ];
  const currentPath = location.pathname.replace(/\/+$/, '') || '/';
  const swipeIndex = navItems.findIndex((item) => item.to === currentPath);
  useSwipeTabs(mainRef, navItems.map((item) => item.to), swipeIndex);

  // Pull to refresh only where the page listens for refresh requests.
  // Program detail listens too, but it shows a check-in code form, so the pull is ignored while typing (PullToRefresh skips inputs).
  const isProgramDetail = sectionPath === 'programs' && location.pathname.split('/').length > 4;
  const refreshable = ['', 'programs', 'circulars', 'calendar', 'leaderboard', 'members'].includes(sectionPath);
  const showJoinBar = !isProgramDetail && sectionPath !== 'admin' && ((!membership && !inAnotherUnit) || Boolean(joinMsg));

  const accentStyle = getUnitAccentStyle(unit.theme_colour);
  useStatusBarTint(unit.theme_colour);
  const accentTint = accentStyle ? String((accentStyle as Record<string, string>)['--color-unit-accent-tint']) : null;
  const showDockJoin = !membership && !inAnotherUnit && sectionPath !== 'admin' && !isProgramDetail;
  const dockStatus = !isProgramDetail && sectionPath !== 'admin' ? joinMsg : null;

  // The top navbar lives outside .unit-themed, so share the accent tint with it (and the dock) through <html>.
  useEffect(() => {
    if (!accentTint) return;
    const root = document.documentElement;
    root.style.setProperty('--unit-surface', accentTint);
    root.dataset.unitSurface = '1';
    return () => {
      root.style.removeProperty('--unit-surface');
      delete root.dataset.unitSurface;
    };
  }, [accentTint]);

  // Soft edge fades so the tab strip reads as scrollable: right while more remains, left once scrolled.
  const fadeMask = `linear-gradient(to right, ${atStart ? 'black' : 'transparent'}, black ${atStart ? '0px' : '40px'}, black calc(100% - ${atEnd ? '0px' : '56px'}), ${atEnd ? 'black' : 'transparent'})`;
  const navMaskStyle: React.CSSProperties =
    atStart && atEnd ? {} : { WebkitMaskImage: fadeMask, maskImage: fadeMask };

  return (
    <div className={`relative isolate -mt-[var(--nav-h,0px)] min-h-dvh overflow-x-clip pb-16 pt-[var(--nav-h,0px)] ${unitThemeClass(accentStyle)}`} style={accentStyle}>
      {sectionPath !== 'admin' && <MoodBackground word={unit.name.split(/\s+/)[0] || unit.name} />}
      <section>
        <HeroSurface>
        <div className="mx-auto max-w-6xl px-4 pt-10">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4 sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1
                    data-unit-title
                    className="break-words text-3xl font-bold text-ssf-ink sm:text-5xl"
                    style={{ viewTransitionName: UNIT_TITLE_TRANSITION } as React.CSSProperties}
                  >
                    {unit.name}
                  </h1>
                  {unit.status !== 'approved' && (
                    <span className="rounded-full border border-ssf-blue-border bg-ssf-blue-tint px-2.5 py-0.5 text-xs font-semibold text-ssf-blue-dark">
                      {unit.status.toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-ssf-muted sm:gap-2 sm:text-sm">
                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-ssf-border bg-white px-2 py-0.5 sm:px-2.5 sm:py-1">
                    <MapPin className="hidden h-3.5 w-3.5 shrink-0 sm:block text-ssf-green" aria-hidden="true" />
                    <span className="min-w-0 break-words">
                      {unit.district}
                      {unit.division ? `, ${unit.division}` : ''}
                    </span>
                  </span>
                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-ssf-border bg-white px-2 py-0.5 sm:px-2.5 sm:py-1 tabular-nums">
                    <Users className="hidden h-3.5 w-3.5 shrink-0 sm:block" aria-hidden="true" />
                    <CountUp value={unit.member_count} playKey={`${unit.id}:members`} /> members
                  </span>
                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-ssf-border bg-white px-2 py-0.5 sm:px-2.5 sm:py-1 font-semibold tabular-nums text-ssf-green">
                    <Award className="hidden h-3.5 w-3.5 shrink-0 sm:block" aria-hidden="true" />
                    <CountUp value={unit.total_points} playKey={`${unit.id}:points`} /> points awarded
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!membership && !inAnotherUnit && (
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={joining}
                  className={`${ui.btnPrimary} ${showJoinBar ? 'max-sm:hidden' : ''}`}
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  {joining ? 'Sending...' : 'Join Unit'}
                </button>
              )}
              {inAnotherUnit && activeUnit && (
                <Link
                  to="/dashboard"
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-ssf-border bg-ssf-subtle px-4 py-2 text-xs font-semibold text-ssf-muted hover:text-ssf-ink"
                >
                  Member of {activeUnit.name}
                </Link>
              )}
              {membership?.status === 'pending' && (
                <>
                  <button
                    type="button"
                    disabled
                    className={`${ui.btnPrimary} !border !border-ssf-border !bg-ssf-subtle !text-ssf-muted !opacity-100`}
                  >
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    Request sent
                  </button>
                  <button
                    type="button"
                    onClick={handleLeave}
                    disabled={joining}
                    className={`${ui.btnSecondary} text-xs`}
                  >
                    {joining ? 'Cancelling...' : 'Cancel Request'}
                  </button>
                </>
              )}
              {membership?.status === 'rejected' && !inAnotherUnit && (
                <>
                  <span className="inline-flex min-h-[44px] items-center rounded-xl border border-ssf-danger-border bg-ssf-card px-4 py-2 text-xs font-semibold text-ssf-danger">
                    Request Declined
                  </span>
                  <button
                    type="button"
                    onClick={handleJoin}
                    disabled={joining}
                    className={ui.btnPrimary}
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    {joining ? 'Sending...' : 'Request to Join Again'}
                  </button>
                </>
              )}
              {membership?.status === 'approved' && (
                <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-ssf-border bg-ssf-subtle px-4 py-2 text-xs font-semibold text-ssf-green">
                  <UserCheck className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  {membership.role === 'admin' ? 'Unit Admin' : 'Unit Member'}
                </span>
              )}
              {admin && (
                <Link to={`/u/${unit.slug}/admin`} className={ui.btnPrimary}>
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  {t('Unit Admin')}
                </Link>
              )}
            </div>
          </div>

          {joinMsg && (
            <p
              role="status"
              className="mt-3 rounded-xl border border-ssf-border bg-ssf-subtle px-4 py-2.5 text-xs font-medium text-ssf-green"
            >
              {joinMsg}
            </p>
          )}

        </div>
        </HeroSurface>
      </section>

      {/* Unit Sub-navigation: sticky below the navbar on phones */}
      <div
        ref={stickyRef}
        className={`no-print sticky top-[var(--nav-offset,0px)] z-30 mt-8 hidden border-b border-ssf-border bg-white/80 backdrop-blur-md transition-[top] duration-300 ease-out motion-reduce:transition-none sm:static sm:block sm:bg-transparent sm:backdrop-blur-none ${
          stuck
            ? 'after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-gradient-to-b after:from-white/80 after:to-white/0'
            : ''
        }`}
      >
        <div className="mx-auto max-w-6xl">
          <nav
            ref={navRef}
            onScroll={updateEdge}
            aria-label={`${unit.name} sections`}
            style={navMaskStyle}
            className="scrollbar-none flex snap-x snap-mandatory scroll-px-4 gap-1 overflow-x-auto px-4 pb-3 pt-1 sm:pb-4 sm:pt-0"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex min-h-[44px] shrink-0 snap-start items-center justify-start gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition duration-200 sm:text-sm ${
                      isActive
                        ? 'bg-ssf-green-tint text-ssf-green ring-1 ring-inset ring-ssf-green-border'
                        : 'text-ssf-muted hover:bg-ssf-subtle hover:text-ssf-ink'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      <main ref={mainRef} key={location.pathname} className="ssf-tab-fade mx-auto max-w-6xl px-4 pt-10">{children}</main>

      {refreshable && (
        <Suspense fallback={null}>
          <PullToRefresh enabled />
        </Suspense>
      )}
      <UnitDock
        label={`${unit.name} sections`}
        items={tabItems}
        membersPath={navItems[5].to}
        adminPath={admin ? `/u/${unit.slug}/admin` : null}
        showJoin={showDockJoin}
        joining={joining}
        onJoin={handleJoin}
        status={dockStatus}
        onDismissStatus={() => setJoinMsg(null)}
        action={dockAction}
        actionStatus={dockActionStatus}
      />
    </div>
  );
}
