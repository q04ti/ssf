import { useState } from 'react';
import { Award, MapPin, Users } from 'lucide-react';
import { CountUp } from '../CountUp';
import { formatDate } from '../../lib/format';
import type { UnitSummary } from '../../types';

interface UnitIdCardProps {
  unit: UnitSummary;
  /** Date (YYYY-MM-DD) of the next upcoming program, from already loaded programs. */
  nextProgramDate: string | null;
  /** Rank among units this month, only when derivable from the public unit list. */
  rank: { position: number; total: number } | null;
}

/** Flippable unit ID card. Tap or press Enter or Space to turn it over. */
export function UnitIdCard({ unit, nextProgramDate, rank }: UnitIdCardProps) {
  const [flipped, setFlipped] = useState(false);
  const place = [unit.district, unit.division].filter(Boolean).join(', ');
  return (
    <button
      type="button"
      aria-pressed={flipped}
      aria-label={`${unit.name} ID card. ${flipped ? 'Showing details' : 'Showing summary'}. Press to turn over.`}
      onClick={() => setFlipped((f) => !f)}
      className="ssf-flip block h-48 w-full touch-manipulation rounded-2xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ssf-green"
    >
      <span className="ssf-flip-inner relative block h-full w-full" data-flipped={flipped ? 'true' : 'false'}>
        <span
          aria-hidden={flipped}
          className="ssf-flip-face absolute inset-0 flex flex-col justify-between rounded-2xl border border-ssf-green-border bg-ssf-green-tint p-5"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-ssf-green">SSF Unit ID</span>
          <span>
            <span className="block break-words text-2xl font-extrabold leading-tight text-ssf-ink">{unit.name}</span>
            {place && (
              <span className="mt-1 flex items-center gap-1.5 text-xs font-medium text-ssf-muted">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-ssf-green" aria-hidden="true" />
                <span className="min-w-0 break-words">{place}</span>
              </span>
            )}
          </span>
          <span className="flex items-center justify-between text-xs font-semibold text-ssf-muted">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Users className="h-3.5 w-3.5 text-ssf-green" aria-hidden="true" />
              {unit.member_count} {unit.member_count === 1 ? 'member' : 'members'}
            </span>
            <span>Tap to flip</span>
          </span>
        </span>
        <span
          aria-hidden={!flipped}
          className="ssf-flip-face ssf-flip-back absolute inset-0 flex flex-col justify-between rounded-2xl border border-ssf-border bg-white p-5"
        >
          <span className="grid grid-cols-2 gap-3">
            <span>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-ssf-muted">Members</span>
              <span className="block text-2xl font-extrabold tabular-nums text-ssf-ink">
                <CountUp value={unit.member_count} />
              </span>
            </span>
            <span>
              <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-ssf-muted">
                <Award className="h-3 w-3" aria-hidden="true" />
                Points
              </span>
              <span className="block text-2xl font-extrabold tabular-nums text-ssf-green">
                <CountUp value={unit.total_points} />
              </span>
            </span>
          </span>
          <span className="space-y-1 text-xs text-ssf-muted">
            <span className="block">
              <span className="font-semibold text-ssf-ink">Next program: </span>
              {nextProgramDate ? formatDate(nextProgramDate) : 'None scheduled'}
            </span>
            {rank && (
              <span className="block">
                <span className="font-semibold text-ssf-ink">This month: </span>
                <span className="tabular-nums">
                  #{rank.position} of {rank.total} units
                </span>
              </span>
            )}
          </span>
        </span>
      </span>
    </button>
  );
}
