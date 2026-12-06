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
import type { UnitSummary } from '../types';

interface UnitShellProps {
  unit: UnitSummary;
  children: React.ReactNode;
}

export function UnitShell({ unit, children }: UnitShellProps) {
  const { user, isUnitAdmin, getMembershipForUnit, refreshAuth } = useAuth();
  const navigate = useNavigate();
  const [joining, setJoining] = useState(false);
  const [joinMsg, setJoinMsg] = useState<string | null>(null);

  const membership = getMembershipForUnit(unit.id);
  const admin = isUnitAdmin(unit.id);
  const accent = unit.theme_colour || '#059669';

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
      setJoinMsg('Join request sent! Awaiting Unit Admin approval.');
    } catch (err) {
      setJoinMsg(err instanceof Error ? err.message : 'Could not send request.');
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
    <div className="min-h-screen bg-slate-50 pb-12">
      {/* Unit Header Banner */}
      <section className="border-b border-slate-200 bg-white">
        <div className="h-2 w-full" style={{ backgroundColor: accent }} />
        <div className="mx-auto max-w-6xl px-4 py-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5 sm:items-center">
              {unit.logo_url ? (
                <img
                  src={unit.logo_url}
                  alt={`${unit.name} logo`}
                  className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 object-cover shadow-sm"
                />
              ) : (
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold text-white shadow-sm"
                  style={{ backgroundColor: accent }}
                >
                  {unit.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-xl font-extrabold text-slate-900 sm:text-2xl">{unit.name}</h1>
                  {unit.status !== 'approved' && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                      {unit.status.toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600 sm:text-sm">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {unit.district}
                    {unit.division ? ` · ${unit.division}` : ''}
                  </span>
                  <span>•</span>
                  <span>{unit.member_count} members</span>
                  <span>•</span>
                  <span className="font-semibold text-emerald-700">{unit.total_points} pts awarded</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!membership && (
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={joining}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                  style={{ backgroundColor: accent }}
                >
                  <UserPlus className="h-4 w-4" />
                  {joining ? 'Sending...' : 'Join Unit'}
                </button>
              )}
              {membership?.status === 'pending' && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800">
                  Join Request Pending
                </span>
              )}
              {membership?.status === 'approved' && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800">
                  <UserCheck className="h-4 w-4" />
                  {membership.role === 'admin' ? 'Unit Admin' : 'Unit Member'}
                </span>
              )}
              {admin && (
                <Link
                  to={`/u/${unit.slug}/admin`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
                >
                  <Settings className="h-4 w-4" />
                  Unit Admin
                </Link>
              )}
            </div>
          </div>

          {joinMsg && (
            <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              {joinMsg}
            </p>
          )}

          {/* Unit Sub-navigation */}
          <nav className="no-print -mx-4 mt-4 flex gap-1 overflow-x-auto border-t border-slate-100 px-4 pt-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-4 pt-6">{children}</main>
    </div>
  );
}
