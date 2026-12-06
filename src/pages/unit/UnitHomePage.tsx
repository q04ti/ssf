import { Calendar, FileText, MapPin, Megaphone, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LevelBadge } from '../../components/LevelBadge';
import { UnitShell } from '../../components/UnitShell';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate, formatTime, isPastProgram } from '../../lib/levels';
import type { Circular, LeaderboardEntry, Program, UnitUpdate } from '../../types';

interface FeedItem {
  id: string;
  kind: 'program' | 'circular' | 'update';
  timestamp: string;
  title: string;
  subtitle: string;
  body: string;
  tag: string;
  imageUrl?: string | null;
  href?: string;
}

export function UnitHomePage() {
  const { slug } = useParams();
  const { unit, loading, error } = useUnit(slug);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [circulars, setCirculars] = useState<Circular[]>([]);
  const [updates, setUpdates] = useState<UnitUpdate[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    if (!unit) return;
    Promise.all([
      api.getProgramsForUnit(unit.id),
      api.getCircularsForUnit(unit.id),
      api.getUpdatesForUnit(unit.id),
      api.getLeaderboard(unit.id, 'month'),
    ]).then(([p, c, u, lb]) => {
      setPrograms(p);
      setCirculars(c);
      setUpdates(u);
      setLeaderboard(lb);
    });
  }, [unit]);

  const upcomingPrograms = useMemo(
    () => programs.filter((p) => !isPastProgram(p)).slice(0, 3),
    [programs]
  );

  const feedItems = useMemo<FeedItem[]>(() => {
    if (!unit) return [];
    const items: FeedItem[] = [];
    for (const p of programs) {
      items.push({
        id: `prog-${p.id}`,
        kind: 'program',
        timestamp: p.created_at,
        title: p.title,
        subtitle: `${formatDate(p.date)}, ${formatTime(p.start_time)} at ${p.venue}`,
        body: p.description,
        tag: isPastProgram(p) ? 'Past Program' : p.category,
        imageUrl: p.photos[0] || p.image_url,
        href: `/u/${unit.slug}/programs/${p.id}`,
      });
    }
    for (const c of circulars) {
      items.push({
        id: `circ-${c.id}`,
        kind: 'circular',
        timestamp: c.published_at,
        title: c.title,
        subtitle: `Circular published ${formatDate(c.published_at)}`,
        body: c.body,
        tag: c.category,
        href: `/u/${unit.slug}/circulars`,
      });
    }
    for (const u of updates) {
      items.push({
        id: `upd-${u.id}`,
        kind: 'update',
        timestamp: u.created_at,
        title: u.title,
        subtitle: `Unit ${u.update_type} on ${formatDate(u.created_at)}`,
        body: u.body,
        tag: u.update_type === 'shoutout' ? 'Shoutout' : u.update_type,
        imageUrl: u.image_url,
      });
    }
    return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [unit, programs, circulars, updates]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="h-10 w-64 rounded-lg bg-[#EEF2EC]" />
        <div className="mt-6 h-48 rounded-[16px] bg-[#F5F8F4]" />
      </div>
    );
  }
  if (error || !unit) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="font-display text-xl font-bold text-[#14261B]">{error || 'Unit not found'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-[#356E3E] hover:underline">
          Back to all units
        </Link>
      </div>
    );
  }

  const memberOfMonth = leaderboard[0] && leaderboard[0].points > 0 ? leaderboard[0] : null;

  return (
    <UnitShell unit={unit}>
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left / Main Column */}
        <div className="space-y-10 lg:col-span-8">
          {/* Member of the Month Spotlight (featured card) */}
          {memberOfMonth && (
            <div className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#356E3E]">
                    Member of the Month
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#14261B]">{memberOfMonth.display_name}</p>
                  <p className="mt-0.5 text-sm text-[#465F4C]">
                    <span className="font-semibold tabular-nums text-[#245330]">{memberOfMonth.points} pts</span> this
                    month across {memberOfMonth.programs_attended} attended programs
                  </p>
                </div>
                <LevelBadge level={memberOfMonth.level} />
              </div>
            </div>
          )}

          {/* Upcoming Programs — open list with hairline dividers */}
          <section>
            <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
              <h2 className="font-display text-xl font-extrabold text-[#14261B]">Upcoming Programs</h2>
              <Link
                to={`/u/${unit.slug}/programs`}
                className="text-xs font-semibold text-[#356E3E] hover:underline"
              >
                View all
              </Link>
            </div>
            {upcomingPrograms.length === 0 ? (
              <p className="mt-4 text-sm text-[#465F4C]">No upcoming programs posted yet.</p>
            ) : (
              <div className="divide-y divide-[#E5EAE6]">
                {upcomingPrograms.map((p) => (
                  <Link
                    key={p.id}
                    to={`/u/${unit.slug}/programs/${p.id}`}
                    className="flex flex-col justify-between gap-3 py-4 transition duration-150 hover:bg-[#F5F8F4] sm:flex-row sm:items-center sm:px-2"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#356E3E]">
                        {p.category}
                      </span>
                      <h3 className="mt-1 text-base font-bold text-[#14261B]">{p.title}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#465F4C]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#356E3E]" />
                          {formatDate(p.date)}, {formatTime(p.start_time)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#356E3E]" />
                          {p.venue}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-[#465F4C]">
                        <Users className="h-3.5 w-3.5 text-[#356E3E]" />
                        {p.rsvp_count ?? 0} going
                      </span>
                      <span className="inline-flex min-h-[44px] items-center rounded-[12px] bg-[#245330] px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)]">
                        Open
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Unit Feed / Timeline — open editorial feed with hairline dividers */}
          <section>
            <h2 className="font-display border-b border-[#E5EAE6] pb-3 text-xl font-extrabold text-[#14261B]">
              Unit Feed and Timeline
            </h2>
            <div className="divide-y divide-[#E5EAE6]">
              {feedItems.map((item) => {
                const Icon =
                  item.kind === 'program' ? Calendar : item.kind === 'circular' ? FileText : Megaphone;
                return (
                  <article key={item.id} className="py-6">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="mb-4 h-52 w-full rounded-[14px] border border-[#D6DFC8] object-cover sm:h-60"
                        loading="lazy"
                      />
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#356E3E]">
                        <Icon className="h-3.5 w-3.5" />
                        {item.tag}
                      </span>
                      <span className="text-xs text-[#465F4C]">{item.subtitle}</span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#14261B]">{item.title}</h3>
                    <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-[#465F4C]">
                      {item.body}
                    </p>
                    {item.href && (
                      <Link
                        to={item.href}
                        className="mt-3 inline-block text-xs font-semibold text-[#356E3E] hover:underline"
                      >
                        View details
                      </Link>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-8 lg:col-span-4">
          <section className="rounded-[16px] border border-[#D6DFC8] bg-white p-6 shadow-[0_1px_2px_rgba(20,40,25,0.06),0_8px_24px_rgba(20,40,25,0.08)]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-[#14261B]">Monthly Top 5</h2>
              <Link
                to={`/u/${unit.slug}/leaderboard`}
                className="text-xs font-semibold text-[#356E3E] hover:underline"
              >
                Full board
              </Link>
            </div>
            <div className="mt-4 divide-y divide-[#E5EAE6]">
              {leaderboard.slice(0, 5).map((entry) => (
                <div key={entry.user_id} className="flex items-center justify-between py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`font-display w-7 shrink-0 tabular-nums ${
                        entry.rank === 1 ? 'text-lg font-extrabold text-[#245330]' : 'text-sm font-bold text-[#465F4C]'
                      }`}
                    >
                      #{entry.rank}
                    </span>
                    <div className="min-w-0">
                      <p className={`truncate text-[#14261B] ${entry.rank === 1 ? 'text-base font-extrabold' : 'text-sm font-semibold'}`}>
                        {entry.display_name}
                      </p>
                      <p className="text-[11px] text-[#465F4C]">{entry.level}</p>
                    </div>
                  </div>
                  <span className="font-display shrink-0 text-sm font-extrabold tabular-nums text-[#245330]">
                    {entry.points} pts
                  </span>
                </div>
              ))}
              {leaderboard.length === 0 && (
                <p className="py-3 text-sm text-[#465F4C]">No points recorded this month yet.</p>
              )}
            </div>
          </section>

          <section className="border-t border-[#E5EAE6] pt-6">
            <h2 className="font-display text-lg font-extrabold text-[#14261B]">About {unit.name}</h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#465F4C]">{unit.description}</p>
            <div className="mt-4 space-y-1.5 text-xs text-[#465F4C]">
              <p>
                <strong className="text-[#14261B]">District:</strong> {unit.district}
              </p>
              {unit.division && (
                <p>
                  <strong className="text-[#14261B]">Division / Sector:</strong> {unit.division}
                </p>
              )}
              {unit.whatsapp_number && (
                <a
                  href={`https://wa.me/${unit.whatsapp_number.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex min-h-[44px] items-center rounded-[12px] bg-[#245330] px-4 py-2.5 font-semibold text-white shadow-[0_4px_12px_rgba(36,83,48,0.25)] transition duration-150 ease-out hover:-translate-y-px hover:bg-[#1C4125]"
                >
                  Message Unit on WhatsApp
                </a>
              )}
            </div>
          </section>

          <section className="border-t border-[#E5EAE6] pt-6">
            <h2 className="font-display text-base font-extrabold text-[#14261B]">How Points Work</h2>
            <ul className="mt-3 space-y-2 text-xs text-[#465F4C]">
              <li className="flex justify-between">
                <span>Attend a program</span>
                <strong className="tabular-nums text-[#14261B]">+10 pts</strong>
              </li>
              <li className="flex justify-between">
                <span>RSVP and attend</span>
                <strong className="tabular-nums text-[#14261B]">+5 bonus pts</strong>
              </li>
              <li className="flex justify-between">
                <span>Volunteer or help organise</span>
                <strong className="tabular-nums text-[#14261B]">+20 pts</strong>
              </li>
              <li className="flex justify-between">
                <span>Lead, win, or perform</span>
                <strong className="tabular-nums text-[#14261B]">+30 pts</strong>
              </li>
            </ul>
            <p className="mt-3 text-[11px] leading-relaxed text-[#465F4C]">
              Reach 150 points for a Silver certificate or 300 points for Gold priority seats and certificate.
            </p>
          </section>
        </aside>
      </div>
    </UnitShell>
  );
}
