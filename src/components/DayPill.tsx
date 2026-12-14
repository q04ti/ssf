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
