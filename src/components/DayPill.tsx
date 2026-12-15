import { relativeDay } from '../lib/format';

/** "Today" / "Tomorrow" pill for a YYYY-MM-DD date (Asia/Kolkata). Renders nothing otherwise. */
export function DayPill({ date, className = '' }: { date: string; className?: string }) {
  const day = relativeDay(date);
  if (!day) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full bg-ssf-green px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${className}`}
    >
      {day === 'today' ? 'Today' : 'Tomorrow'}
    </span>
  );
}

/** Small "You" tag for the signed-in user's own row. */
export function YouTag() {
  return (
    <span className="inline-flex items-center rounded-full bg-ssf-green px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
      You
    </span>
  );
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Small date tile for a YYYY-MM-DD date: day number over short month. Renders nothing for bad input. */
export function DateTile({ date, className = '' }: { date: string; className?: string }) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return null;
  const month = SHORT_MONTHS[Number(m[2]) - 1];
  if (!month) return null;
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-ssf-green-tint leading-none text-ssf-green ring-1 ring-inset ring-ssf-green-border ${className}`}
    >
      <span className="text-lg font-bold tabular-nums">{Number(m[3])}</span>
      <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider">{month}</span>
    </span>
  );
}

/** Same-size sibling of DateTile that shows a clock time such as "7:00 PM". */
export function TimeTile({ time, className = '' }: { time: string; className?: string }) {
  const m = /^(\d{1,2}:\d{2})\s*(AM|PM)$/i.exec(time.trim());
  if (!m) return null;
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-ssf-green-tint leading-none text-ssf-green ring-1 ring-inset ring-ssf-green-border ${className}`}
    >
      <span className="text-[13px] font-bold tabular-nums">{m[1]}</span>
      <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider">{m[2]}</span>
    </span>
  );
}
