import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { DateTile, TimeTile } from './DayPill';

interface TimelineRowProps {
  /** Type label shown small, muted and uppercase, e.g. "Circular". */
  label: string;
  title: string;
  /** YYYY-MM-DD date for the date tile. */
  dateKey: string;
  /** Formatted time such as "7:00 PM". When set, a time tile replaces the date tile. */
  timeLabel?: string;
  /** Upcoming rows get a filled accent dot, past rows a hollow grey one. */
  upcoming: boolean;
  /** Optional pill next to the label (e.g. Today). */
  datePill?: ReactNode;
  /** Optional time/venue line. */
  meta?: string;
  /** Draw the dot on the timeline rail. Set false for a flat list inside one panel. */
  rail?: boolean;
  /** Full content shown on expand. */
  children: ReactNode;
}

/**
 * Expandable row for the unit timeline. Same behaviour as CollapsibleRow (button, aria-expanded,
 * in-place panel) with a flat layout: dot on the timeline rail, date tile, label, title, chevron.
 * Must be rendered inside a `relative pl-5` container that draws the rail.
 */
export function TimelineRow({ label, title, dateKey, upcoming, timeLabel, datePill, meta, rail = true, children }: TimelineRowProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="relative">
      {rail && (
        <span
          aria-hidden="true"
          className={`absolute -left-5 top-[22px] h-2.5 w-2.5 rounded-full ${
            upcoming ? 'bg-ssf-green' : 'border-2 border-ssf-border bg-white'
          }`}
        />
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[44px] w-full items-start gap-3 rounded-lg py-3 pr-1 text-left transition-colors hover:bg-ssf-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green motion-reduce:transition-none"
      >
        {timeLabel && /\d/.test(timeLabel) ? (
          <TimeTile time={timeLabel} className={upcoming ? '' : 'opacity-70'} />
        ) : (
          <DateTile date={dateKey} className={upcoming ? '' : 'opacity-70'} />
        )}
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold uppercase tracking-wider text-ssf-muted">
            <span>{label}</span>
            {datePill}
          </span>
          <span className="mt-0.5 block break-words text-[15px] font-bold leading-snug text-ssf-ink">{title}</span>
          {meta && <span className="mt-0.5 block break-words text-xs text-ssf-muted">{meta}</span>}
        </span>
        <ChevronDown
          className={`mt-1 h-4 w-4 shrink-0 text-ssf-muted/70 transition-transform duration-200 motion-reduce:transition-none ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      <div
        id={panelId}
        role="region"
        aria-label={title}
        aria-hidden={!open}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pb-3 pl-[56px] pr-1">{children}</div>
        </div>
      </div>
    </div>
  );
}
