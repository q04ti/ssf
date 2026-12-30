import { t } from '../../lib/i18n';
import FadeImage from '../../components/FadeImage';
import { Avatar } from '../../components/Avatar';
import { ArrowRight, Award, Calendar, FileText, Gift, Info, MapPin, Megaphone, Newspaper, Pin, Trophy, Users } from 'lucide-react';
import { IconTile } from '../../components/Assets';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LevelBadge, StreakBadge } from '../../components/LevelBadge';
import {
  FeedSkeleton,
  ProgramRowsSkeleton,
  UnitHomeSkeleton,
  UnitShellSkeleton,
} from '../../components/Skeletons';
import { ClampedText } from '../../components/ClampedText';
import { TimelineRow } from '../../components/TimelineRow';
import { DateTile, DayPill, YouTag } from '../../components/DayPill';
import { EmptyState, ErrorNotice } from '../../components/StateViews';
import { EmptyInbox, NoPoints, NoPrograms, NoRewards } from '../../components/Illustrations';
import { useConfirm } from '../../components/ConfirmDialog';
import { UnitSection } from '../../components/UnitLayout';
import { Reveal } from '../../components/Reveal';
import { TiltCard } from '../../components/TiltCard';
import { canTiltPhone, requestTiltPermission } from '../../lib/tilt';
import { StoryCards } from '../../components/unit/StoryCards';
import type { StorySlide } from '../../components/unit/StoryCards';
import { ProgramQuickView } from '../../components/unit/ProgramQuickView';
import { UnitIdCard } from '../../components/unit/UnitIdCard';
import { UnitRace } from '../../components/unit/UnitRace';
import { useAuth } from '../../context/AuthContext';
import { UnitPolls } from '../../components/unit/UnitPolls';
import { hasSwrOrPending, peekSwr, preloadSwr, useSwr } from '../../hooks/useSwr';
import { useUnit } from '../../hooks/useUnit';
import { api } from '../../lib/api';
import { formatDate, formatDateShort, formatDateTime, formatTime } from '../../lib/format';
import { isPastProgram } from '../../lib/levels';
import { PointsTicker } from '../../components/PointsTicker';
import { usePointsDelta } from '../../hooks/usePointsDelta';
import { haptic } from '../../lib/motion';
import { markUnitPrefetchHit, markUnitSection } from '../../lib/perfMarks';
import { unitHomeQueries, unitKeys } from '../../lib/unitQueries';
import { GoingCount } from '../../components/unit/ProgramRsvp';
import { useOnRefresh } from '../../lib/refresh';
import { ui } from '../../lib/ui';
import type { Circular, LeaderboardEntry, Program, RewardItem, UnitUpdate } from '../../types';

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
  pinned?: boolean;
  /** Short date and optional time/venue line for the collapsed row. */
  shortDate: string;
  programDate?: string;
  meta?: string;
  /** YYYY-MM-DD shown on the date tile (program date, or publish date in IST). */
  dateKey: string;
  /** Sort key: program start (date + time) or publish timestamp. */
  sortKey: string;
  /** True for programs that have not ended yet. */
  upcoming: boolean;
}

const istDay = (ts: string) => {
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
};

const EMPTY_PROGRAMS: Program[] = [];
const EMPTY_CIRCULARS: Circular[] = [];
const EMPTY_UPDATES: UnitUpdate[] = [];
const EMPTY_LEADERBOARD: LeaderboardEntry[] = [];

export function UnitHomePage() {
  const { slug } = useParams();
  const { unit, loading, error, reload } = useUnit(slug);
  const confirm = useConfirm();
  const [attempt, setAttempt] = useState(0);
  const { user, getMembershipForUnit } = useAuth();
  // One request per section, using the keys and fetchers shared with prefetchUnitContent. The last result paints
  // instantly on revisit, and a prefetch that is still running is reused instead of asked for again.
  const q = unit ? unitHomeQueries(unit) : null;
  const { data: programData, error: programsError } = useSwr(q?.programs.key ?? null, () => (q as NonNullable<typeof q>).programs.fetch(), 'Failed to load programs', attempt);
  const { data: circularData, error: circularsError } = useSwr(q?.circulars.key ?? null, () => (q as NonNullable<typeof q>).circulars.fetch(), 'Failed to load circulars', attempt);
  const { data: updateData, error: updatesError } = useSwr(q?.updates.key ?? null, () => (q as NonNullable<typeof q>).updates.fetch(), 'Failed to load updates', attempt);
  const { data: leaderboardData, error: leaderboardError } = useSwr(q?.leaderboard.key ?? null, () => (q as NonNullable<typeof q>).leaderboard.fetch(), 'Failed to load leaderboard', attempt);
  // Each section is ready as soon as the data it renders has arrived (or failed), not when everything has.
  const programsReady = programData !== undefined || programsError !== null;
  const leaderboardReady = leaderboardData !== undefined || leaderboardError !== null;
  const feedReady =
    programsReady && (circularData !== undefined || circularsError !== null) && (updateData !== undefined || updatesError !== null);
  const feedError = programsError ?? circularsError ?? updatesError;
  // Real data only: a section counts once it is painted from data, never from a skeleton or an error.
  useEffect(() => {
    if (feedReady && feedError === null) markUnitSection('feed', 3);
  }, [feedReady, feedError]);
  useEffect(() => {
    if (leaderboardData !== undefined) markUnitSection('leaderboard', 3);
  }, [leaderboardData]);
  // How many section queries a prefetch had already stored or started before this page asked (counted before the effects above run).
  // A unit that was not cached at mount had no prefetched sections, so it counts 0.
  const [prefetchHits] = useState(() =>
    q ? [q.programs, q.circulars, q.updates, q.leaderboard, q.rewards].filter((x) => hasSwrOrPending(x.key)).length : 0,
  );
  const hasUnit = Boolean(unit);
  useEffect(() => {
    if (hasUnit) markUnitPrefetchHit(prefetchHits, 5);
  }, [hasUnit, prefetchHits]);
  const programs = programData ?? EMPTY_PROGRAMS;
  const circulars = circularData ?? EMPTY_CIRCULARS;
  const updates = updateData ?? EMPTY_UPDATES;
  const leaderboard = leaderboardData ?? EMPTY_LEADERBOARD;
  // A prefetched reward catalogue paints on the first render. For a member the list waits for the (private) balance
  // so "need N more" never flashes with a zero balance.
  const prefetchedRewards = q ? peekSwr<RewardItem[]>(q.rewards.key) : undefined;
  const [rewards, setRewards] = useState<RewardItem[]>(() => prefetchedRewards?.filter((i) => i.is_active) ?? []);
  const [balance, setBalance] = useState(0);
  const [rewardsLoadedFor, setRewardsLoadedFor] = useState<string | null>(() =>
    prefetchedRewards && unit && getMembershipForUnit(unit.id)?.status !== 'approved' ? unit.id : null,
  );
  const [rewardsError, setRewardsError] = useState<string | null>(null);
  const [tiltPhone, setTiltPhone] = useState(false);
  const [redeemingId, setRedeemingId] = useState<string | null>(null);
  const [redeemMsg, setRedeemMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // Read-only list used for the unit race and rank. A failure simply hides those parts.
  const { data: allUnits = null } = useSwr(unitKeys.publicUnits(), () => api.getPublicUnits(), 'Failed to load units');

  const membership = unit ? getMembershipForUnit(unit.id) : undefined;
  const isApprovedMember = membership?.status === 'approved';
  const unitId = unit?.id;
  // Only compare once rewards for this unit have loaded, so the first value never looks like a change.
  const balanceDelta = usePointsDelta(
    user && unitId && isApprovedMember && rewardsLoadedFor === unitId && !rewardsError ? `${user.id}:${unitId}:balance` : null,
    balance,
  );

  // `fresh` skips the prefetched catalogue (after a redeem or a retry); otherwise a prefetch is reused.
  const fetchRewards = useCallback(async (fresh = false) => {
    if (!unitId || !slug) return null;
    const rewardsQuery = unitHomeQueries({ id: unitId, slug }).rewards;
    const [items, balanceRes] = await Promise.all([
      fresh ? rewardsQuery.fetch() : preloadSwr(rewardsQuery.key, rewardsQuery.fetch),
      isApprovedMember ? api.getMyRewardBalance(unitId) : Promise.resolve({ spendable: 0 }),
    ]);
    return { items: items.filter((i) => i.is_active), spendable: balanceRes.spendable };
  }, [unitId, slug, isApprovedMember]);

  const loadRewards = useCallback(async () => {
    try {
      const res = await fetchRewards(true);
      if (res) {
        setRewards(res.items);
        setBalance(res.spendable);
        setRewardsError(null);
      }
    } catch (err) {
      setRewardsError(err instanceof Error ? err.message : 'Could not load rewards.');
    } finally {
      setRewardsLoadedFor(unitId ?? null);
    }
  }, [fetchRewards, unitId]);

  useEffect(() => {
    let cancelled = false;
    fetchRewards()
      .then((res) => {
        if (cancelled || !res) return;
        setRewards(res.items);
        setBalance(res.spendable);
        setRewardsError(null);
      })
      .catch((err) => {
        if (!cancelled) setRewardsError(err instanceof Error ? err.message : 'Could not load rewards.');
      })
      .finally(() => {
        if (!cancelled) setRewardsLoadedFor(unitId ?? null);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchRewards, unitId]);

  const handleRedeem = async (item: RewardItem) => {
    const ok = await confirm({
      title: 'Redeem this reward?',
      message: `"${item.title}" will cost ${item.points_cost} points, deducted from your balance right away.`,
      confirmLabel: 'Redeem',
      variant: 'default',
    });
    if (!ok) return;
    setRedeemingId(item.id);
    setRedeemMsg(null);
    try {
      await api.redeemReward(item.id);
      setRedeemMsg({ kind: 'ok', text: `Redeemed "${item.title}". Ask a unit admin to hand it over.` });
    } catch (err) {
      setRedeemMsg({ kind: 'error', text: err instanceof Error ? err.message : 'Could not redeem this reward.' });
    } finally {
      setRedeemingId(null);
      await loadRewards();
    }
  };

  useOnRefresh(() => setAttempt((n) => n + 1));

  const upcomingPrograms = useMemo(
    () => programs.filter((p) => !isPastProgram(p)).slice(0, 3),
    [programs]
  );

  const nextProgramDate = useMemo(() => {
    const next = programs
      .filter((p) => !isPastProgram(p))
      .sort((a, b) => `${a.date}T${a.start_time || '00:00'}`.localeCompare(`${b.date}T${b.start_time || '00:00'}`))[0];
    return next?.date ?? null;
  }, [programs]);

  const feedItems = useMemo<FeedItem[]>(() => {
    if (!unit) return [];
    const items: FeedItem[] = [];
    for (const p of programs) {
      items.push({
        id: `prog-${p.id}`,
        kind: 'program',
        timestamp: p.created_at,
        title: p.title,
        subtitle: `${formatDateTime(p.date, p.start_time)} at ${p.venue}`,
        body: p.description,
        tag: isPastProgram(p) ? 'Past Program' : p.category,
        imageUrl: p.photos[0] || null,
        href: `/u/${unit.slug}/programs/${p.id}`,
        shortDate: formatDateShort(p.date),
        programDate: p.date,
        meta: `${formatTime(p.start_time)} at ${p.venue}`,
        dateKey: p.date,
        sortKey: `${p.date}T${p.start_time || '00:00'}`,
        upcoming: !isPastProgram(p),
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
        shortDate: formatDateShort(c.published_at),
        dateKey: istDay(c.published_at),
        sortKey: c.published_at,
        upcoming: false,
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
        pinned: !!u.pinned_at,
        shortDate: formatDateShort(u.created_at),
        dateKey: istDay(u.created_at),
        sortKey: u.created_at,
        upcoming: false,
      });
    }
    return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [unit, programs, circulars, updates]);

  // At most one update is pinned per unit (enforced in the database). It leaves the normal feed while pinned.
  const pinnedItem = useMemo(() => feedItems.find((i) => i.pinned) ?? null, [feedItems]);
  const regularItems = useMemo(() => feedItems.filter((i) => !i.pinned), [feedItems]);
  // Upcoming = programs that have not ended; soonest first. Everything else (past programs,
  // circulars, updates) is "Earlier", newest first.
  // Recent updates shown in the Announcements carousel are left out of the feed so nothing appears twice.
  const announcementItems = useMemo(
    () => regularItems.filter((i) => i.kind === 'update').slice(0, 6),
    [regularItems]
  );
  const feedList = useMemo(() => {
    const shown = new Set(announcementItems.map((i) => i.id));
    return regularItems.filter((i) => !shown.has(i.id));
  }, [regularItems, announcementItems]);
  const comingUp = useMemo(
    () => feedList.filter((i) => i.upcoming).sort((a, b) => a.sortKey.localeCompare(b.sortKey)),
    [feedList]
  );
  const earlier = useMemo(
    () => feedList.filter((i) => !i.upcoming).sort((a, b) => b.sortKey.localeCompare(a.sortKey)),
    [feedList]
  );

  const announcementSlides = useMemo<StorySlide[]>(
    () =>
      announcementItems
        .map((item) => ({
          id: item.id,
          label: item.title,
          content: (
            <article className="h-full rounded-xl border border-ssf-border bg-white p-4">
              {item.imageUrl && (
                <FadeImage
                  src={item.imageUrl}
                  alt={item.title}
                  frameClassName="mb-3 aspect-[16/9] rounded-lg border border-ssf-border bg-ssf-subtle"
                />
              )}
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ssf-green">
                <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                {item.tag}
                <span aria-hidden="true">&middot;</span>
                <span className="font-semibold normal-case tracking-normal text-ssf-muted">{item.shortDate}</span>
              </p>
              <h3 className="mt-2 break-words text-lg font-bold text-ssf-ink">{item.title}</h3>
              <ClampedText
                text={item.body}
                className="mt-1.5 whitespace-pre-line break-words text-[15px] leading-relaxed text-ssf-muted"
              />
            </article>
          ),
        })),
    [announcementItems]
  );

  const topSlides = useMemo<StorySlide[]>(
    () =>
      leaderboard.slice(0, 5).map((entry) => ({
        id: entry.user_id,
        label: `${entry.display_name}, rank ${entry.rank}`,
        content: (
          <div
            className={`flex h-full items-center gap-4 rounded-xl border p-4 ${
              entry.user_id === user?.id ? 'border-ssf-green-border bg-ssf-green-tint' : 'border-ssf-border bg-white'
            }`}
          >
            <span className="w-8 shrink-0 text-center text-3xl font-extrabold tabular-nums text-ssf-green">
              {entry.rank}
            </span>
            <Avatar name={entry.display_name} />
            <div className="min-w-0 flex-1">
              <p className={`line-clamp-2 break-words text-ssf-ink ${entry.rank === 1 ? 'text-base font-extrabold' : 'text-sm font-semibold'}`}>
                {entry.display_name}
                {entry.user_id === user?.id && <span className="ml-2 align-middle"><YouTag /></span>}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ssf-muted">
                <LevelBadge level={entry.level} />
                {!!entry.streak && <StreakBadge weeks={entry.streak} className="text-ssf-green" />}
              </p>
            </div>
            <span className="shrink-0 text-sm font-bold tabular-nums text-ssf-green">{entry.points} pts</span>
          </div>
        ),
      })),
    [leaderboard, user?.id]
  );

  const renderCompactItem = (item: FeedItem) => {
    return (
      <TimelineRow
        key={item.id}
        label={item.tag}
        title={item.title}
        dateKey={item.dateKey}
        upcoming={item.upcoming}
        datePill={item.programDate ? <DayPill date={item.programDate} /> : undefined}
        meta={item.meta}
      >
        {item.imageUrl && (
          <FadeImage
            src={item.imageUrl}
            alt={item.title}
            frameClassName="mb-3 aspect-[16/9] rounded-xl border border-ssf-border bg-ssf-subtle"
          />
        )}
        <p className="text-xs text-ssf-muted">{item.subtitle}</p>
        {item.body?.trim() && (
          <p className="mt-1.5 whitespace-pre-line break-words text-[15px] leading-relaxed text-ssf-muted">
            {item.body}
          </p>
        )}
        {item.href && (
          <Link to={item.href} className="mt-2 inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline">
            View details
          </Link>
        )}
      </TimelineRow>
    );
  };

  const renderFeedItem = (item: FeedItem, pinned = false) => {
    const Icon = item.kind === 'program' ? Calendar : item.kind === 'circular' ? FileText : Megaphone;
    return (
      <article
        key={item.id}
        className={`${ui.panel} ${pinned ? '' : 'border-l-2 border-ssf-green'}`}
        aria-label={pinned ? `Pinned: ${item.title}` : undefined}
      >
        {item.imageUrl && (
          <FadeImage
            src={item.imageUrl}
            alt={item.title}
            frameClassName="mb-4 aspect-[16/9] rounded-xl border border-ssf-border bg-ssf-subtle"
          />
        )}
        {pinned ? (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold uppercase tracking-wider text-ssf-muted">
            <span className="inline-flex items-center gap-1 rounded-full bg-ssf-green-tint px-2 py-0.5 text-ssf-green">
              <Pin className="h-3 w-3" aria-hidden="true" />
              Pinned
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>{item.tag}</span>
            <span aria-hidden="true">&middot;</span>
            <span className="font-semibold normal-case tracking-normal">{item.shortDate}</span>
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-ssf-green">
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {item.tag}
            </span>
            <span className="text-xs text-ssf-muted">{item.subtitle}</span>
          </div>
        )}
        <h3 className="mt-2 break-words text-lg font-bold text-ssf-ink">{item.title}</h3>
        <ClampedText
          text={item.body}
          className="mt-1.5 whitespace-pre-line break-words text-[15px] leading-relaxed text-ssf-muted"
        />
        {item.href && (
          <Link to={item.href} className="mt-3 inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline">
            View details
          </Link>
        )}
      </article>
    );
  };

  if (loading) {
    return (
      <UnitShellSkeleton>
        <UnitHomeSkeleton />
      </UnitShellSkeleton>
    );
  }
  if (error || !unit) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <ErrorNotice message={error || 'Unit not found.'} onRetry={() => void reload()} />
        <Link to="/" className="mt-4 inline-flex min-h-[44px] items-center sm:min-h-0 text-sm font-semibold text-ssf-green hover:underline">
          Back to all units
        </Link>
      </main>
    );
  }

  const rank = (() => {
    if (!allUnits || allUnits.length < 2) return null;
    const sorted = [...allUnits].sort((a, b) => b.activity_score - a.activity_score);
    const i = sorted.findIndex((u) => u.id === unit.id);
    return i < 0 ? null : { position: i + 1, total: sorted.length };
  })();
  const memberOfMonth = leaderboard[0] && leaderboard[0].points > 0 ? leaderboard[0] : null;

  return (
    <UnitSection>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Main column */}
        <div className="min-w-0 space-y-10 lg:col-span-8">
          {!feedReady && <div aria-hidden="true" className="h-28 animate-pulse rounded-2xl bg-ssf-subtle motion-reduce:animate-none" />}
          {feedReady && pinnedItem && renderFeedItem(pinnedItem, true)}
          <UnitPolls unitId={unit.id} isMember={isApprovedMember} isAdmin={isApprovedMember && membership?.role === 'admin'} />
          {!leaderboardReady && <div aria-hidden="true" className="h-28 animate-pulse rounded-2xl bg-ssf-subtle motion-reduce:animate-none" />}
          {memberOfMonth && (
            <Reveal className="rounded-2xl border border-ssf-border bg-white p-5 sm:p-6">
              <div className="relative flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-ssf-green">
                    Member of the Month
                  </p>
                  <p className="mt-1 break-words text-3xl font-extrabold text-ssf-ink">
                    {memberOfMonth.display_name}
                  </p>
                  <p className="mt-0.5 text-sm text-ssf-ink/85">
                    <span className="font-semibold tabular-nums text-ssf-ink">{memberOfMonth.points} pts</span> this
                    month across {memberOfMonth.programs_attended} attended programs
                  </p>
                </div>
                <LevelBadge level={memberOfMonth.level} />
              </div>
            </Reveal>
          )}

          {allUnits && allUnits.length >= 2 && (
            <Reveal>
              <UnitRace units={allUnits} currentId={unit.id} />
            </Reveal>
          )}

          {feedReady && announcementSlides.length > 0 && (
            <Reveal>
              <section className={ui.panel} aria-labelledby="announcements-heading">
                <h2 id="announcements-heading" className={`flex items-center gap-2.5 text-xl font-bold text-ssf-ink ${ui.sectionHeader}`}>
                  <IconTile icon={Megaphone} />
                  {t('Announcements')}
                </h2>
                <StoryCards label="Announcements" slides={announcementSlides} />
              </section>
            </Reveal>
          )}

          {/* Upcoming Programs */}
          <Reveal as="section" className={ui.panel}>
            <div className={`flex items-center justify-between ${ui.sectionHeader}`}>
              <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Calendar} />Upcoming Programs</h2>
              <Link
                to={`/u/${unit.slug}/programs`}
                className="inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline"
              >
                View all
              </Link>
            </div>
            {!programsReady ? (
              <ProgramRowsSkeleton count={3} />
            ) : programsError && programData === undefined ? (
              <ErrorNotice message={programsError} onRetry={() => setAttempt((n) => n + 1)} />
            ) : upcomingPrograms.length === 0 ? (
              <EmptyState
                illustration={<NoPrograms />}
                compact
                title="No upcoming programs"
                description="No upcoming programs posted yet."
                action={
                  <Link to={`/u/${unit.slug}/programs`} className={`${ui.btnSecondary} text-xs`}>
                    View all programs
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-ssf-border">
                {upcomingPrograms.map((p) => (
                  <div
                    key={p.id}
                    className="relative flex flex-col justify-between gap-3 py-3 transition-colors hover:bg-ssf-subtle sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                    <DateTile date={p.date} />
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-ssf-muted">
                        {p.category}
                      </span>
                      <h3 className="mt-0.5 break-words text-base font-bold text-ssf-ink">
                        <Link
                          to={`/u/${unit.slug}/programs/${p.id}`}
                          className="rounded-md after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ssf-green focus-visible:after:ring-inset"
                        >
                          {p.title}
                        </Link>
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ssf-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                          {formatDateTime(p.date, p.start_time)}
                          <DayPill date={p.date} />
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                          {p.venue}
                        </span>
                      </div>
                    </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums text-ssf-muted">
                        <Users className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                        <GoingCount programId={p.id} />
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-ssf-green-border px-3 py-1 text-xs font-semibold text-ssf-green">
                        View
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <ProgramQuickView program={p} unit={unit} onChanged={() => setAttempt((n) => n + 1)} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Reveal>

          {/* Rewards */}
          <Reveal>
          <section className={ui.panel} aria-labelledby="rewards-heading">
            <div className={`flex flex-wrap items-center justify-between gap-2 ${ui.sectionHeader}`}>
              <h2 id="rewards-heading" className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Gift} />{t('Rewards')}</h2>
              {isApprovedMember && (
                <span className="text-sm font-semibold text-ssf-ink">
                  Your balance: <span className="tabular-nums text-ssf-green"><PointsTicker value={balance} delta={balanceDelta} /> pts</span>
                </span>
              )}
            </div>
            {redeemMsg && (
              <div
                role={redeemMsg.kind === 'error' ? 'alert' : 'status'}
                className={`mb-3 rounded-xl px-4 py-3 text-sm font-medium ${
                  redeemMsg.kind === 'error' ? 'bg-ssf-danger-bg text-ssf-danger' : 'bg-ssf-green-tint text-ssf-green'
                }`}
              >
                {redeemMsg.text}
              </div>
            )}
            {!user && (
              <p className="mb-1 text-sm text-ssf-muted">
                Log in to redeem rewards.{' '}
                <Link
                  to={`/auth/login?next=${encodeURIComponent(`/u/${unit.slug}`)}`}
                  className="font-semibold text-ssf-green hover:underline"
                >
                  {t('Log in')}
                </Link>
              </p>
            )}
            {rewardsLoadedFor !== unit.id ? (
              <ProgramRowsSkeleton count={2} />
            ) : rewardsError ? (
              <ErrorNotice message={rewardsError} onRetry={() => void loadRewards()} />
            ) : rewards.length === 0 ? (
              <EmptyState
                illustration={<NoRewards />}
                compact
                title="No rewards yet"
                description="Rewards you can redeem with points will show up here."
              />
            ) : (
              <>
              {!tiltPhone && canTiltPhone() && (
                <button
                  type="button"
                  onClick={() => {
                    haptic(10);
                    void requestTiltPermission().then(setTiltPhone);
                  }}
                  className="mb-1 inline-flex min-h-[44px] items-center rounded-xl border border-ssf-border bg-white px-4 text-xs font-semibold text-ssf-ink transition-colors hover:bg-ssf-subtle"
                >
                  Tilt your phone
                </button>
              )}
              <div className="divide-y divide-ssf-border">
                {rewards.map((item) => {
                  const soldOut = item.stock <= 0;
                  const canAfford = balance >= item.points_cost;
                  const canRedeem = isApprovedMember && !soldOut && canAfford && item.is_active;
                  const needMore = item.points_cost - balance;
                  const reason = !user
                    ? null
                    : !isApprovedMember
                      ? 'Join this unit to redeem'
                      : soldOut
                        ? 'Out of stock'
                        : !item.is_active
                          ? 'Not available right now'
                          : !canAfford
                            ? `You need ${needMore} more ${needMore === 1 ? 'point' : 'points'}`
                            : null;
                  const reasonId = `redeem-reason-${item.id}`;
                  return (
                    <TiltCard key={item.id} className="py-4" orientation={tiltPhone}>
                      {item.image_url && (
                        <FadeImage
                          src={item.image_url}
                          alt={item.title}
                          frameClassName="mb-2 aspect-[16/9] w-full max-w-xs rounded-lg border border-ssf-border"
                        />
                      )}
                      <div className="flex items-start gap-3">
                        <IconTile icon={Gift} />
                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-base font-bold text-ssf-ink">{item.title}</h3>
                          {item.description && (
                            <p className="mt-0.5 break-words text-xs text-ssf-muted">{item.description}</p>
                          )}
                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold tabular-nums">
                              <span className="rounded-full border border-ssf-green-border bg-ssf-green-tint px-2.5 py-0.5 text-ssf-green">
                                {item.points_cost} pts
                              </span>
                              <span
                                className={`rounded-full border px-2.5 py-0.5 ${
                                  soldOut
                                    ? 'border-ssf-danger-border bg-ssf-danger-bg text-ssf-danger'
                                    : 'border-ssf-border bg-white text-ssf-muted'
                                }`}
                              >
                                {soldOut ? 'Out of stock' : `${item.stock} left`}
                              </span>
                            </div>
                            {user && (
                              <button
                                type="button"
                                aria-describedby={reason ? reasonId : undefined}
                                disabled={!canRedeem || redeemingId !== null}
                                onClick={() => void handleRedeem(item)}
                                className={`${ui.btnPrimary} shrink-0 border border-transparent !px-4 text-xs disabled:border-ssf-border disabled:bg-white disabled:text-ssf-muted disabled:opacity-100 disabled:hover:bg-white disabled:active:scale-100`}
                                title={
                                  !isApprovedMember
                                    ? 'Only approved unit members can redeem'
                                    : soldOut
                                      ? 'Out of stock'
                                      : !canAfford
                                        ? 'Not enough points'
                                        : undefined
                                }
                              >
                                {redeemingId === item.id ? 'Redeeming...' : 'Redeem'}
                              </button>
                            )}
                          </div>
                          {reason && (
                            <p id={reasonId} className="mt-1 text-right text-xs text-ssf-muted">
                              {reason}
                            </p>
                          )}
                        </div>
                      </div>
                    </TiltCard>
                  );
                })}
              </div>
              </>
            )}
          </section>
          </Reveal>

          {/* Unit Feed / Timeline */}
          {feedReady && feedList.length === 0 && !pinnedItem && announcementItems.length > 0 ? null : (
          <Reveal as="section">
            <h2 className={`flex items-center gap-2.5 text-xl font-bold text-ssf-ink ${ui.sectionHeader}`}>
              <IconTile icon={Newspaper} />
              Unit Feed and Timeline
            </h2>
            {!feedReady ? (
              <FeedSkeleton count={2} />
            ) : feedError && feedItems.length === 0 ? (
              <div className="mt-4">
                <ErrorNotice message={feedError} onRetry={() => setAttempt((n) => n + 1)} />
              </div>
            ) : feedList.length === 0 && !pinnedItem ? (
              <div className="mt-4">
                <EmptyState
                  illustration={<EmptyInbox />}
                  title="Nothing in the feed yet"
                  description="Programs, circulars, and unit updates published by the committee will show up here."
                />
              </div>
            ) : (
              <div className={`${ui.panel} mt-4`}>
                <div className="relative pl-5">
                  <span aria-hidden="true" className="absolute bottom-3 left-[4.5px] top-3 w-px bg-ssf-border" />
                  {[
                    { name: 'Coming up', items: comingUp },
                    { name: 'Earlier', items: earlier },
                  ]
                    .filter((g) => g.items.length > 0)
                    .map((g, gi) => (
                      <div key={g.name} className={gi > 0 ? 'mt-4' : ''}>
                        <h3 className="py-1 text-xs font-bold uppercase tracking-wider text-ssf-ink">{g.name}</h3>
                        <div className="divide-y divide-ssf-border">{g.items.map((item) => renderCompactItem(item))}</div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </Reveal>
          )}
        </div>

        {/* Sidebar */}
        <aside className="min-w-0 space-y-8 lg:col-span-4">
          <UnitIdCard
            unit={unit}
            nextProgramDate={nextProgramDate}
            rank={rank}
          />
          <section className={ui.panel}>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Trophy} />Monthly Top 5</h2>
              <Link
                to={`/u/${unit.slug}/leaderboard`}
                className="inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline"
              >
                Full board
              </Link>
            </div>
            {!leaderboardReady ? (
              <div className="mt-4">
                <ProgramRowsSkeleton count={5} />
              </div>
            ) : leaderboardError && leaderboardData === undefined ? (
              <div className="mt-4">
                <ErrorNotice message={leaderboardError} onRetry={() => setAttempt((n) => n + 1)} />
              </div>
            ) : (
            <div className="mt-4">
              {topSlides.length > 0 && (
                <div className="lg:hidden">
                  <StoryCards label="Monthly Top 5" slides={topSlides} />
                </div>
              )}
              {/* Desktop keeps the glanceable five-row list. */}
              <div className="hidden divide-y divide-ssf-border lg:block">
                {leaderboard.slice(0, 5).map((entry) => (
                  <div
                    key={entry.user_id}
                    className={`flex items-center justify-between gap-3 py-3 ${entry.user_id === user?.id ? '-mx-2 rounded-lg bg-ssf-green/10 px-2' : ''}`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-4 shrink-0 text-center text-xs font-semibold tabular-nums text-ssf-muted">
                        {entry.rank}
                      </span>
                      <Avatar name={entry.display_name} />
                      <div className="min-w-0">
                        <p className={`line-clamp-2 break-words text-ssf-ink ${entry.rank === 1 ? 'text-base font-extrabold' : 'text-sm font-semibold'}`}>
                          {entry.display_name}
                          {entry.user_id === user?.id && <span className="ml-2 align-middle"><YouTag /></span>}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ssf-muted">
                          <LevelBadge level={entry.level} />
                          {!!entry.streak && <StreakBadge weeks={entry.streak} className="text-ssf-green" />}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm font-bold tabular-nums text-ssf-green">{entry.points} pts</span>
                  </div>
                ))}
              </div>
              {leaderboard.length === 0 && (
                <EmptyState
                  illustration={<NoPoints />}
                  compact
                  title="No points yet"
                  description="No points recorded this month yet."
                />
              )}
            </div>
            )}
          </section>

          <section className={ui.panel}>
            <h2 className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Info} />About {unit.name}</h2>
            <p className="mt-2.5 break-words text-[15px] leading-relaxed text-ssf-muted">{unit.description}</p>
            <div className="mt-4 space-y-1.5 text-xs text-ssf-muted">
              <p>
                <strong className="text-ssf-ink">District:</strong> {unit.district}
              </p>
              {unit.division && (
                <p>
                  <strong className="text-ssf-ink">Division / Sector:</strong> {unit.division}
                </p>
              )}
              {unit.whatsapp_number && (
                <a
                  href={`https://wa.me/${unit.whatsapp_number.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className={`${ui.btnPrimary} mt-3`}
                >
                  Message Unit on WhatsApp
                </a>
              )}
            </div>
          </section>

          <section className={`relative overflow-hidden ${ui.panel}`}>
            <h2 className="relative flex items-center gap-2.5 text-xl font-bold text-ssf-ink"><IconTile icon={Award} />How Points Work</h2>
            <ul className="relative mt-3 space-y-2 text-xs text-ssf-ink/85">
              <li className="flex justify-between">
                <span>Attend a program</span>
                <strong className="tabular-nums text-ssf-ink">+10 pts</strong>
              </li>
              <li className="flex justify-between">
                <span>RSVP and attend</span>
                <strong className="tabular-nums text-ssf-ink">+5 bonus pts</strong>
              </li>
              <li className="flex justify-between">
                <span>Volunteer or help organise</span>
                <strong className="tabular-nums text-ssf-ink">+20 pts</strong>
              </li>
              <li className="flex justify-between">
                <span>Lead, win, or perform</span>
                <strong className="tabular-nums text-ssf-ink">+30 pts</strong>
              </li>
            </ul>
            <p className="relative mt-3 text-[11px] leading-relaxed text-ssf-ink/85">
              Reach 150 points for a Silver certificate or 300 points for Gold priority seats and certificate.
            </p>
          </section>
        </aside>
      </div>
    </UnitSection>
  );
}
