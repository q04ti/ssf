import { Award, Calendar, Crown, FileText, MapPin, Megaphone, Sparkles, Trophy, Users } from 'lucide-react';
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
        subtitle: `${formatDate(p.date)} · ${formatTime(p.start_time)} · ${p.venue}`,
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
        subtitle: `Circular · ${formatDate(c.published_at)}`,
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
        subtitle: `Unit ${u.update_type} · ${formatDate(u.created_at)}`,
        body: u.body,
        tag: u.update_type === 'shoutout' ? 'Shoutout' : u.update_type,
        imageUrl: u.image_url,
      });
    }
    return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [unit, programs, circulars, updates]);

  if (loading) {
    return <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[#465F4C]">Loading unit...</div>;
  }
  if (error || !unit) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <p className="font-display text-xl font-bold text-[#245330]">{error || 'Unit not found'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold text-[#356E3E] hover:underline">
          Back to all units
        </Link>
      </div>
    );
  }

  const memberOfMonth = leaderboard[0] && leaderboard[0].points > 0 ? leaderboard[0] : null;

  return (
    <UnitShell unit={unit}>
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left / Main Column: Timeline Feed */}
        <div className="space-y-8 lg:col-span-8">
          {/* Member of the Month Spotlight */}
          {memberOfMonth && (
            <div className="rounded-[20px] border border-[#DFC896] bg-[#F5ECD7]/70 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#245330] text-[#F5ECD7]">
                    <Crown className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7C5D1A]">
                      Member of the Month
                    </p>
                    <p className="text-base font-bold text-[#1B3B24]">{memberOfMonth.display_name}</p>
                    <p className="text-xs text-[#465F4C]">
                      {memberOfMonth.points} pts this month · {memberOfMonth.programs_attended} programs attended
                    </p>
                  </div>
                </div>
                <LevelBadge level={memberOfMonth.level} />
              </div>
            </div>
          )}

          {/* Upcoming Programs Preview */}
          <section className="rounded-[20px] border border-[#D6DFC8] bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#245330]">Upcoming Programs</h2>
              <Link
                to={`/u/${unit.slug}/programs`}
                className="text-xs font-semibold text-[#356E3E] hover:underline"
              >
                View all
              </Link>
            </div>
            {upcomingPrograms.length === 0 ? (
              <p className="mt-3 text-sm text-[#465F4C]">No upcoming programs posted yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {upcomingPrograms.map((p) => (
                  <Link
                    key={p.id}
                    to={`/u/${unit.slug}/programs/${p.id}`}
                    className="flex flex-col justify-between gap-3 rounded-[16px] border border-[#D6DFC8] bg-[#ECF1E2] p-4 transition hover:border-[#B6C89F] hover:bg-white sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-[#DCE5CD] px-2.5 py-0.5 text-[11px] font-semibold text-[#245330]">
                        {p.category}
                      </span>
                      <h3 className="mt-1.5 text-base font-bold text-[#1B3B24]">{p.title}</h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#465F4C]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#356E3E]" />
                          {formatDate(p.date)} · {formatTime(p.start_time)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#356E3E]" />
                          {p.venue}
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#465F4C]">
                        <Users className="h-3.5 w-3.5 text-[#356E3E]" />
                        {p.rsvp_count ?? 0} going
                      </span>
                      <span className="rounded-full bg-[#245330] px-3.5 py-1.5 text-xs font-semibold text-white">
                        Open
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Live Unit Feed / Timeline */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#245330]">Unit Feed &amp; Timeline</h2>
            {feedItems.map((item) => {
              const Icon =
                item.kind === 'program' ? Calendar : item.kind === 'circular' ? FileText : Megaphone;
              return (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-[20px] border border-[#D6DFC8] bg-white transition hover:shadow-[0_8px_24px_rgba(15,61,46,0.05)]"
                >
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-48 w-full object-cover sm:h-56"
                      loading="lazy"
                    />
                  )}
                  <div className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCE5CD] px-3 py-0.5 text-[11px] font-semibold text-[#245330]">
                        <Icon className="h-3 w-3 text-[#356E3E]" />
                        {item.tag}
                      </span>
                      <span className="text-xs text-[#465F4C]">{item.subtitle}</span>
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-[#1B3B24]">{item.title}</h3>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-[#465F4C]">
                      {item.body}
                    </p>
                    {item.href && (
                      <Link
                        to={item.href}
                        className="mt-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[#356E3E] hover:underline"
                      >
                        View details →
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        </div>

        {/* Right Sidebar: Monthly Leaderboard Top 5 + About */}
        <aside className="space-y-6 lg:col-span-4">
          <section className="rounded-[20px] border border-[#D6DFC8] bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#356E3E]" />
                <h2 className="font-display text-lg font-bold text-[#245330]">Monthly Top 5</h2>
              </div>
              <Link
                to={`/u/${unit.slug}/leaderboard`}
                className="text-xs font-semibold text-[#356E3E] hover:underline"
              >
                Full board
              </Link>
            </div>
            <div className="mt-4 space-y-2.5">
              {leaderboard.slice(0, 5).map((entry) => (
                <div
                  key={entry.user_id}
                  className="flex items-center justify-between rounded-2xl border border-[#D6DFC8] bg-[#ECF1E2] px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="font-display flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#DCE5CD] text-xs font-bold text-[#245330]">
                      #{entry.rank}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#1B3B24]">{entry.display_name}</p>
                      <p className="text-[11px] text-[#465F4C]">{entry.level}</p>
                    </div>
                  </div>
                  <span className="font-display shrink-0 text-sm font-bold text-[#245330]">
                    {entry.points} pts
                  </span>
                </div>
              ))}
              {leaderboard.length === 0 && (
                <p className="text-sm text-[#465F4C]">No points recorded this month yet.</p>
              )}
            </div>
          </section>

          <section className="rounded-[20px] border border-[#D6DFC8] bg-white p-6">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#356E3E]" />
              <h2 className="font-display text-lg font-bold text-[#245330]">About {unit.name}</h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#465F4C]">{unit.description}</p>
            <div className="mt-4 space-y-1.5 border-t border-[#D6DFC8] pt-3 text-xs text-[#465F4C]">
              <p>
                <strong className="text-[#1B3B24]">District:</strong> {unit.district}
              </p>
              {unit.division && (
                <p>
                  <strong className="text-[#1B3B24]">Division / Sector:</strong> {unit.division}
                </p>
              )}
              {unit.whatsapp_number && (
                <a
                  href={`https://wa.me/${unit.whatsapp_number.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#245330] px-4 py-2 font-semibold text-white transition hover:bg-[#356E3E]"
                >
                  Message Unit on WhatsApp
                </a>
              )}
            </div>
          </section>

          <section className="rounded-[20px] border border-[#D6DFC8] bg-white p-6">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#356E3E]" />
              <h2 className="font-display text-base font-bold text-[#245330]">How Points Work</h2>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-[#465F4C]">
              <li>• Attend a program: <strong className="text-[#1B3B24]">+10 pts</strong></li>
              <li>• RSVP + Attend: <strong className="text-[#1B3B24]">+5 bonus pts</strong></li>
              <li>• Volunteer / Help organise: <strong className="text-[#1B3B24]">+20 pts</strong></li>
              <li>• Lead / Win / Perform: <strong className="text-[#1B3B24]">+30 pts</strong></li>
              <li className="pt-1 text-[11px]">
                Hit 150 pts (Silver) or 300 pts (Gold) for downloadable certificates &amp; priority seats!
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </UnitShell>
  );
}
