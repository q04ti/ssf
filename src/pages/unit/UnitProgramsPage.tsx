import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProgramQuickView } from '../../components/unit/ProgramQuickView';
import { TimelineRow } from '../../components/TimelineRow';
import { DateTile, DayPill } from '../../components/DayPill';
import { SectionHero } from '../../components/PageHeader';
import { ui } from '../../lib/ui';
import { useOnRefresh } from '../../lib/refresh';
import { ProgramCardsSkeleton, SectionHeroSkeleton, UnitShellSkeleton } from '../../components/Skeletons';
import { EmptyState, ErrorNotice, UnitLoadError } from '../../components/StateViews';
import { NoPrograms } from '../../components/Illustrations';
import { UnitSection } from '../../components/UnitLayout';
import { useUnit } from '../../hooks/useUnit';
import { ProgramRsvp, RsvpCountSkeleton } from '../../components/unit/ProgramRsvp';
import { unitHomeQueries, unitKeys } from '../../lib/unitQueries';
import { useSwr } from '../../hooks/useSwr';
import { formatDate, formatTime } from '../../lib/format';
import { getPriorityReservedSeats, isPastProgram } from '../../lib/levels';
import type { Program } from '../../types';

const EMPTY_PROGRAMS: Program[] = [];

export function UnitProgramsPage() {
  const { slug } = useParams();
  const { unit, loading, error, reload } = useUnit(slug);
  const [attempt, setAttempt] = useState(0);
  useOnRefresh(() => setAttempt((n) => n + 1));
  const [filter, setFilter] = useState<'upcoming' | 'past' | 'all'>('upcoming');

  const { data: programData, error: dataError } = useSwr(
    unit ? unitKeys.programs(unit.id) : null,
    () => unitHomeQueries(unit as { id: string; slug: string }).programs.fetch(),
    'Failed to load programs',
    attempt,
  );
  const programs = programData ?? EMPTY_PROGRAMS;

  if (error || (!loading && !unit)) {
    return <UnitLoadError message={error || 'Unit not found.'} onRetry={() => void reload()} />;
  }
  if (loading || !unit) {
    return (
      <UnitShellSkeleton>
        <SectionHeroSkeleton />
        <ProgramCardsSkeleton />
      </UnitShellSkeleton>
    );
  }
  const ready = programData !== undefined;

  const visible = programs.filter((p) => {
    if (filter === 'upcoming') return !isPastProgram(p);
    if (filter === 'past') return isPastProgram(p);
    return true;
  });

  const pastVisible = visible.filter((p) => isPastProgram(p));
  const upcomingVisible = visible.filter((p) => !isPastProgram(p));

  return (
    <UnitSection>
      <SectionHero
        variant="arches"
        title="Programs and Events"
        subtitle="RSVP with one tap to reserve your seat and earn 5 bonus points when you attend."
        actions={
        <div className="inline-flex rounded-2xl bg-white p-1 ">
          {(['upcoming', 'past', 'all'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[44px] sm:min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold capitalize transition-colors ${
                filter === tab ? 'ssf-pill-active bg-ssf-blue text-white' : 'text-ssf-muted hover:text-ssf-ink'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        }
      />

      {dataError ? (
        <div className="mt-6">
          <ErrorNotice
            message={dataError}
            onRetry={() => {
              setAttempt((n) => n + 1);
            }}
          />
        </div>
      ) : !ready ? (
        <ProgramCardsSkeleton />
      ) : visible.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            illustration={<NoPrograms />}
            title={`No ${filter} programs`}
            description="Check another filter or come back once the unit committee adds new dates."
          />
        </div>
      ) : (
        <div className="ssf-stagger grid gap-4">
          {upcomingVisible.map((p) => (
            <ProgramRsvp key={p.id} programId={p.id} gated>
            {({ info, ref }) => {
            const rsvps = info?.rsvp_count ?? 0;
            const seatsLeft = p.max_seats !== null && info ? Math.max(0, p.max_seats - rsvps) : null;
            const priorityReserved = getPriorityReservedSeats(p.max_seats);
            return (
              <div
                ref={ref}
                className={`${ui.panel} ${ui.panelHover} group relative flex flex-col justify-between gap-4 overflow-hidden border-l-2 border-ssf-blue hover:border-l-ssf-blue sm:flex-row sm:items-center`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                <DateTile date={p.date} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-ssf-blue-tint px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ssf-blue">
                      {p.category}
                    </span>
                    {seatsLeft !== null && (
                      <span className="text-xs font-semibold tabular-nums text-ssf-blue-dark">
                        {seatsLeft} seats left{priorityReserved > 0 ? ` (${priorityReserved} Gold priority)` : ''}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 break-words text-lg font-bold text-ssf-ink">
                    <Link
                      to={`/u/${unit.slug}/programs/${p.id}`}
                      className="rounded-md after:absolute after:inset-0 after:z-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ssf-green focus-visible:after:ring-inset"
                    >
                      {p.title}
                    </Link>
                  </h3>
                  <p className="mt-1 line-clamp-2 break-words text-sm text-ssf-muted">{p.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-ssf-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                      {formatDate(p.date)}
                      <DayPill date={p.date} />
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                      {formatTime(p.start_time)} to {formatTime(p.end_time)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                      {p.venue}
                    </span>
                  </div>
                </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 tabular-nums text-ssf-muted">
                    <Users className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
                    {info ? `${rsvps} RSVP${rsvps === 1 ? '' : 's'}` : <RsvpCountSkeleton className="min-w-[4.5rem]" />}
                  </span>
                  <span className="inline-block min-w-[6.5rem] rounded-full border border-ssf-green-border px-3 py-1 text-center text-ssf-green">
                    {info?.user_rsvp_status === 'going' ? 'Going' : 'View and RSVP'}
                  </span>
                  <ProgramQuickView
                    program={p}
                    unit={unit}
                    onChanged={() => setAttempt((n) => n + 1)}
                  />
                </div>
              </div>
            );
            }}
            </ProgramRsvp>
          ))}
          {pastVisible.length > 0 && (
            <div className={`${ui.panel} ssf-stagger divide-y divide-ssf-border !py-2`}>
              {pastVisible.map((p) => (
                <TimelineRow
                  key={p.id}
                  label={p.category}
                  title={p.title}
                  dateKey={p.date}
                  upcoming={false}
                  rail={false}
                  meta={`${formatTime(p.start_time)} at ${p.venue}`}
                >
                  <p className="text-xs text-ssf-muted">
                    {formatDate(p.date)}, {formatTime(p.start_time)} to {formatTime(p.end_time)} at {p.venue}
                  </p>
                  {p.description?.trim() && (
                    <p className="mt-1.5 whitespace-pre-line break-words text-[15px] leading-relaxed text-ssf-muted">
                      {p.description}
                    </p>
                  )}
                  <Link
                    to={`/u/${unit.slug}/programs/${p.id}`}
                    className="mt-2 inline-flex min-h-[44px] items-center sm:min-h-0 text-xs font-semibold text-ssf-green hover:underline"
                  >
                    View details
                  </Link>
                </TimelineRow>
              ))}
            </div>
          )}
        </div>
      )}
    </UnitSection>
  );
}
