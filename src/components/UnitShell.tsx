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
      {/* Paper-cut layered unit header */}
      <section className="border-b border-[#E5EAE6] bg-white">
        <UnitStripArt className="h-10 w-full sm:h-12" />
        <div className="mx-auto max-w-6xl px-4 pb-2 pt-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4 sm:items-center">
              {unit.logo_url ? (
                <img
                  src={unit.logo_url}
                  alt={`${unit.name} logo`}
                  className="h-14 w-14 shrink-0 rounded-[14px] border border-[#D6DFC8] object-cover shadow-[0_1px_2px_rgba(20,40,25,0.06)]"
                />
              ) : (
                <div className="font-display flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] bg-[#245330] text-lg font-extrabold text-white shadow-[0_4px_12px_rgba(36,83,48,0.2)]">
                  {unit.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-display truncate text-2xl font-extrabold text-[#14261B] sm:text-3xl">
                    {unit.name}
                  </h1>
                  {unit.status !== 'approved' && (
                    <span className="rounded-full border border-[#D8C284] bg-white px-2.5 py-0.5 text-xs font-semibold text-[#7A5C12]">
                      {unit.status.toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#465F4C] sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#356E3E]" />
                    {unit.district}
                    {unit.division ? `, ${unit.division}` : ''}
                  </span>
                  <span className="tabular-nums">{unit.member_count} members</span>
                  <span className="font-semibold tabular-nums text-[#245330]">
                    {unit.total_points} points awarded
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {!membership && (
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={joining}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#245330] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125] disabled:opacity-50"
                >
                  <UserPlus className="h-4 w-4" />
                  {joining ? 'Sending...' : 'Join Unit'}
                </button>
              )}
              {membership?.status === 'pending' && (
                <span className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[#D8C284] bg-white px-4 py-2 text-xs font-semibold text-[#7A5C12]">
                  Join Request Pending
                </span>
              )}
              {membership?.status === 'approved' && (
                <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2 text-xs font-semibold text-[#245330]">
                  <UserCheck className="h-4 w-4 text-[#356E3E]" />
                  {membership.role === 'admin' ? 'Unit Admin' : 'Unit Member'}
                </span>
              )}
              {admin && (
                <Link
                  to={`/u/${unit.slug}/admin`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[#245330] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125]"
                >
                  <Settings className="h-4 w-4" />
                  Unit Admin
                </Link>
              )}
            </div>
          </div>

          {joinMsg && (
            <p className="mt-3 rounded-[12px] border border-[#D6DFC8] bg-white px-4 py-2.5 text-xs font-medium text-[#245330] shadow-[0_1px_2px_rgba(20,40,25,0.06)]">
              {joinMsg}
            </p>
          )}

          {/* Unit Sub-navigation with crisp underline active indicator */}
          <nav className="no-print -mx-4 mt-5 flex gap-5 overflow-x-auto border-t border-[#E5EAE6] px-4 pt-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex min-h-[44px] shrink-0 items-center gap-1.5 border-b-2 px-1 py-2 text-xs font-semibold transition duration-150 ease-out sm:text-sm ${
                      isActive
                        ? 'border-[#245330] text-[#245330]'
                        : 'border-transparent text-[#465F4C] hover:text-[#14261B]'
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
