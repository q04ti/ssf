import type { Program } from '../types';

function esc(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

/** "2026-12-30" + "18:30:00" -> "20261230T183000" (floating local time, so it lands at the same clock time anywhere). */
function stamp(date: string, time: string): string | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  const t = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!d || !t) return null;
  return `${d[1]}${d[2]}${d[3]}T${t[1].padStart(2, '0')}${t[2]}00`;
}

/** Builds an .ics calendar file for one program, or null when its date or times cannot be read. */
export function buildProgramIcs(program: Program, unitName: string, pageUrl: string): string | null {
  const start = stamp(program.date, program.start_time);
  const end = stamp(program.date, program.end_time);
  if (!start || !end) return null;
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SSF Unit Hub//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${program.id}@ssf-unit-hub`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${esc(program.title)}`,
    `LOCATION:${esc(program.venue)}`,
    `DESCRIPTION:${esc(`${unitName}\n${program.description}\n${pageUrl}`)}`,
    `URL:${pageUrl}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(program.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

/** Hands the .ics to the phone: opens the calendar app, or downloads the file. */
export function downloadIcs(ics: string, fileName: string): void {
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
