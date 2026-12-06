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
import { UnitStripArt } from './AbstractArt';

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
  const accent = '#245330';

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
    <div className="min-h-screen bg-[#ECF1E2] pb-16">
      {/* Unit Header Banner */}
      <section className="border-b border-[#D6DFC8] bg-white">
        <UnitStripArt className="h-8 w-full sm:h-10" />
        <div className="mx-auto max-w-6xl px-4 py-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4 sm:items-center">
              {unit.logo_url ? (
                <img
                  src={unit.logo_url}
                  alt={`${unit.name} logo`}
                  className="h-14 w-14 shrink-0 rounded-2xl border border-[#D6DFC8] object-cover"
                />
              ) : (
                <div
                  className="font-display flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-[#ECF1E2]"
                  style={{ backgroundColor: accent }}
                >
                  {unit.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display truncate text-2xl font-bold text-[#245330] sm:text-3xl">
                    {unit.name}
                  </h1>
                  {unit.status !== 'approved' && (
                    <span className="rounded-full border border-[#DFC896] bg-[#F5ECD7] px-2.5 py-0.5 text-xs font-semibold text-[#7C5D1A]">
                      {unit.status.toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#465F4C] sm:text-sm">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#356E3E]" />
                    {unit.district}
                    {unit.division ? ` · ${unit.division}` : ''}
                  </span>
                  <span>•</span>
                  <span>{unit.member_count} members</span>
                  <span>•</span>
                  <span className="font-semibold text-[#245330]">{unit.total_points} pts awarded</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!membership && (
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={joining}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#356E3E] disabled:opacity-60"
                >
                  <UserPlus className="h-4 w-4" />
                  {joining ? 'Sending...' : 'Join Unit'}
                </button>
              )}
              {membership?.status === 'pending' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFC896] bg-[#F5ECD7] px-4 py-2 text-xs font-semibold text-[#7C5D1A]">
                  Join Request Pending
                </span>
              )}
              {membership?.status === 'approved' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B6C89F] bg-[#DCE5CD] px-4 py-2 text-xs font-semibold text-[#245330]">
                  <UserCheck className="h-4 w-4 text-[#356E3E]" />
                  {membership.role === 'admin' ? 'Unit Admin' : 'Unit Member'}
                </span>
              )}
              {admin && (
                <Link
                  to={`/u/${unit.slug}/admin`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#245330] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#356E3E]"
                >
                  <Settings className="h-4 w-4" />
                  Unit Admin
                </Link>
              )}
            </div>
          </div>

          {joinMsg && (
            <p className="mt-3 rounded-xl border border-[#B6C89F] bg-[#DCE5CD]/60 px-3.5 py-2 text-xs font-medium text-[#245330]">
              {joinMsg}
            </p>
          )}

          {/* Unit Sub-navigation */}
          <nav className="no-print -mx-4 mt-5 flex gap-1.5 overflow-x-auto border-t border-[#D6DFC8] px-4 pt-3.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                      isActive
                        ? 'bg-[#245330] text-white'
                        : 'text-[#465F4C] hover:bg-[#DCE5CD]/60 hover:text-[#245330]'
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

      <main className="mx-auto max-w-6xl px-4 pt-8">{children}</main>
    </div>
  );
}
