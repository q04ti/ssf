const LOCALE = 'en-IN';
const TZ = 'Asia/Kolkata';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function dateParts(d: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat(LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('weekday')}, ${get('day')} ${get('month')} ${get('year')}`;
}

function clockFromHm(h: number, m: number): string {
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

function timeParts(d: Date): string {
  const parts = new Intl.DateTimeFormat(LOCALE, {
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: TZ,
  }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return clockFromHm(h, m);
}

function parseDateOnly(s: string): Date {
  const [y, mo, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, d));
}

/** "Sun, 7 Dec 2026". Accepts YYYY-MM-DD (no timezone shift) or an ISO timestamp (shown in IST). */
export function formatDate(value: string): string {
  if (!value) return '';
  if (DATE_ONLY.test(value)) return dateParts(parseDateOnly(value), 'UTC');
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return dateParts(d, TZ);
}

/** "6:30 PM". Accepts HH:MM[:SS] or an ISO timestamp (shown in IST). */
export function formatTime(value: string): string {
  if (!value) return '';
  const m = /^(\d{1,2}):(\d{2})/.exec(value);
  if (m && !value.includes('T')) return clockFromHm(parseInt(m[1], 10), parseInt(m[2], 10));
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return timeParts(d);
}

/** "Sun, 7 Dec 2026 · 6:30 PM". Pass a YYYY-MM-DD date plus HH:MM time, or a single ISO timestamp. */
export function formatDateTime(value: string, time?: string): string {
  if (!value) return '';
  const date = formatDate(value);
  const clock = time ? formatTime(time) : DATE_ONLY.test(value) ? '' : formatTime(value);
  return clock ? `${date} \u00b7 ${clock}` : date;
}

/** "7 Dec" (adds the year only when it differs from the current IST year). Accepts YYYY-MM-DD or an ISO timestamp. */
export function formatDateShort(value: string): string {
  if (!value) return '';
  const dateOnly = DATE_ONLY.test(value);
  const d = dateOnly ? parseDateOnly(value) : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const timeZone = dateOnly ? 'UTC' : TZ;
  const fmt = (withYear: boolean) =>
    new Intl.DateTimeFormat(LOCALE, {
      day: 'numeric',
      month: 'short',
      ...(withYear ? { year: 'numeric' } : {}),
      timeZone,
    }).format(d);
  const year = (dt: Date, tz: string) => new Intl.DateTimeFormat(LOCALE, { year: 'numeric', timeZone: tz }).format(dt);
  return year(d, timeZone) === year(new Date(), TZ) ? fmt(false) : fmt(true);
}

/** 'today' or 'tomorrow' when a YYYY-MM-DD date is that day in Asia/Kolkata, otherwise null. */
export function relativeDay(value: string): 'today' | 'tomorrow' | null {
  if (!DATE_ONLY.test(value)) return null;
  const todayIst = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: TZ,
  }).format(new Date());
  if (value === todayIst) return 'today';
  const next = parseDateOnly(todayIst);
  next.setUTCDate(next.getUTCDate() + 1);
  return value === next.toISOString().slice(0, 10) ? 'tomorrow' : null;
}
