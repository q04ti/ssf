import {
  Calendar,
  FileText,
  Home,
  MapPin,
  Settings,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { ui } from '../lib/ui';
import type { UnitSummary } from '../types';

interface UnitShellProps {
  unit: UnitSummary;
  children: React.ReactNode;
}

export function UnitShell({ unit, children }: UnitShellProps) {
  const { user, activeUnit, hasUnit, isUnitAdmin, getMembershipForUnit, refreshAuth } = useAuth();
  const navigate = useNavigate();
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
      await refreshAuth();
      setJoinMsg('Join request sent. Your Unit Admin will review it shortly.');
    } catch (err) {
      setJoinMsg(err instanceof Error ? err.message : 'Could not send request.');
    } finally {
      setJoining(false);
    }
  };

  const handleLeave = async () => {
    setJoining(true);
    setJoinMsg(null);
    try {
      await api.leaveUnit(unit.id);
      await refreshAuth();
      setJoinMsg(membership?.status === 'pending' ? 'Join request cancelled.' : `You left ${unit.name}.`);
    } catch (err) {
      setJoinMsg(err instanceof Error ? err.message : 'Could not update unit membership.');
    } finally {
      setJoining(false);
    }
  };

  const navItems = [
    { to: `/u/${unit.slug}`, label: 'Home', icon: Home, end: true },
    { to: `/u/${unit.slug}/programs`, label: 'Programs', icon: Calendar, end: false },
    { to: `/u/${unit.slug}/circulars`, label: 'Circulars', icon: FileText, end: false },
    { to: `/u/${unit.slug}/calendar`, label: 'Calendar', icon: Calendar, end: false },
    { to: `/u/${unit.slug}/leaderboard`, label: 'Leaderboard', icon: Trophy, end: false },
    { to: `/u/${unit.slug}/members`, label: 'Members', icon: Users, end: false },
  ];

  return (
    <div className="min-h-screen bg-white pb-16">
      <section className="border-b border-ssf-border bg-white">
        <div className="mx-auto max-w-6xl px-4 pt-10">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4 sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="break-words text-2xl font-bold text-ssf-ink sm:text-4xl">
                    {unit.name}
                  </h1>
                  {unit.status !== 'approved' && (
                    <span className="rounded-full border border-ssf-blue-border bg-ssf-blue-tint px-2.5 py-0.5 text-xs font-semibold text-ssf-blue-dark">
                      {unit.status.toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-ssf-muted sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                    {unit.district}
                    {unit.division ? `, ${unit.division}` : ''}
                  </span>
                  <span className="tabular-nums">{unit.member_count} members</span>
                  <span className="font-semibold tabular-nums text-ssf-green">
                    {unit.total_points} points awarded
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
                  className={ui.btnPrimary}
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  {joining ? 'Sending...' : 'Join Unit'}
                </button>
              )}
              {inAnotherUnit && activeUnit && (
                <Link
                  to="/dashboard"
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-ssf-border bg-ssf-subtle px-4 py-2 text-xs font-semibold text-ssf-muted hover:text-ssf-ink"
                >
                  Member of {activeUnit.name}
                </Link>
              )}
              {membership?.status === 'pending' && (
                <>
                  <span className="inline-flex min-h-[44px] items-center rounded-lg border border-ssf-blue-border bg-ssf-blue-tint px-4 py-2 text-xs font-semibold text-ssf-blue-dark">
                    Join Request Pending
                  </span>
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
                  <span className="inline-flex min-h-[44px] items-center rounded-lg border border-ssf-danger-border bg-ssf-card px-4 py-2 text-xs font-semibold text-ssf-danger">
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
                <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ssf-border bg-ssf-subtle px-4 py-2 text-xs font-semibold text-ssf-green">
                  <UserCheck className="h-4 w-4 text-ssf-green" aria-hidden="true" />
                  {membership.role === 'admin' ? 'Unit Admin' : 'Unit Member'}
                </span>
              )}
              {admin && (
                <Link to={`/u/${unit.slug}/admin`} className={ui.btnPrimary}>
                  <Settings className="h-4 w-4" aria-hidden="true" />
                  Unit Admin
                </Link>
              )}
            </div>
          </div>

          {joinMsg && (
            <p
              role="status"
              className="mt-3 rounded-lg border border-ssf-border bg-ssf-subtle px-4 py-2.5 text-xs font-medium text-ssf-green"
            >
              {joinMsg}
            </p>
          )}

          {/* Unit Sub-navigation */}
          <nav aria-label={`${unit.name} sections`} className="no-print -mx-4 mt-8 flex gap-1 overflow-x-auto px-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex min-h-[44px] shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                      isActive
                        ? 'border-ssf-green text-ssf-green'
                        : 'border-transparent text-ssf-muted hover:text-ssf-ink'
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
      </section>

      <main className="mx-auto max-w-6xl px-4 pt-10">{children}</main>
    </div>
  );
}
