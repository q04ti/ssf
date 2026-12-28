import { useRef } from 'react';
import { Flag } from 'lucide-react';
import { useInView } from '../../hooks/useMotion';
import { IconTile } from '../Assets';
import { ui } from '../../lib/ui';
import type { UnitSummary } from '../../types';

/** Whole days left in the current month, counted in IST (the app's calendar). */
function daysLeftInMonth(now = new Date()): number {
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
  const total = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth() + 1, 0)).getUTCDate();
  return total - ist.getUTCDate();
}

/** Compares this unit with the most active units this month using real activity scores. */
export function UnitRace({ units, currentId }: { units: UnitSummary[]; currentId: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true });
  if (units.length < 2) return null;

  const sorted = [...units].sort((a, b) => b.activity_score - a.activity_score);
  const rows = sorted.slice(0, 5).map((u) => ({ u, position: sorted.indexOf(u) + 1 }));
  const mine = sorted.findIndex((u) => u.id === currentId);
  if (mine >= 5) rows.push({ u: sorted[mine], position: mine + 1 });
  const max = Math.max(1, sorted[0].activity_score);
  const left = daysLeftInMonth();

  return (
    <section className={ui.panel} aria-labelledby="unit-race-heading">
      <div className={`flex flex-wrap items-center justify-between gap-2 ${ui.sectionHeader}`}>
        <h2 id="unit-race-heading" className="flex items-center gap-2.5 text-xl font-bold text-ssf-ink">
          <IconTile icon={Flag} />
          Unit race
        </h2>
        <span className="text-xs font-semibold tabular-nums text-ssf-muted">
          {left === 0 ? 'Last day of the month' : `${left} ${left === 1 ? 'day' : 'days'} left this month`}
        </span>
      </div>
      <div ref={ref}>
        <ol className="space-y-2.5">
          {rows.map(({ u, position }, i) => {
            const isMe = u.id === currentId;
            const ratio = Math.max(0.03, u.activity_score / max);
            return (
              <li key={u.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
                <span className="text-center text-xs font-semibold tabular-nums text-ssf-muted">{position}</span>
                <span className={`truncate text-sm ${isMe ? 'font-bold text-ssf-ink' : 'font-medium text-ssf-muted'}`}>
                  {u.name}
                  {isMe && <span className="ml-1.5 text-[11px] font-bold uppercase text-ssf-green">This unit</span>}
                </span>
                <span className={`text-xs font-bold tabular-nums ${isMe ? 'text-ssf-green' : 'text-ssf-muted'}`}>
                  {u.activity_score} pts
                </span>
                <span aria-hidden="true" className="col-span-2 col-start-2 block h-2 overflow-hidden rounded-full bg-ssf-subtle">
                  <span
                    className={`ssf-race-bar block h-full w-full rounded-full ${isMe ? 'bg-ssf-green' : 'bg-ssf-green-border'}`}
                    style={{ transform: `scaleX(${seen ? ratio : 0})`, transitionDelay: `${i * 70}ms` }}
                  />
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
