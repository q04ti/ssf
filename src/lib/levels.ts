import { formatDateTime } from './format';
import type { MemberLevel, Program, Unit } from '../types';

export function getLevelBadgeClasses(level: MemberLevel): string {
  switch (level) {
    case 'Gold':
      return 'bg-ssf-blue-tint text-ssf-blue-dark border-ssf-blue-border';
    case 'Silver':
      return 'bg-ssf-subtle text-ssf-green border-ssf-line-strong';
    case 'Bronze':
      return 'bg-ssf-card text-ssf-green border-ssf-border';
    default:
      return 'bg-ssf-card text-ssf-muted border-ssf-border';
  }
}

const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'auth',
  'certificate',
  'create-unit',
  'dashboard',
  'login',
  'logout',
  'signup',
  'units',
  'u',
]);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug.trim().toLowerCase());
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function isPastProgram(program: Pick<Program, 'date' | 'end_time'>): boolean {
  const endDt = new Date(`${program.date}T${program.end_time || '23:59'}`);
  return endDt.getTime() < Date.now();
}

export function computeCheckInExpiry(program: Pick<Program, 'date' | 'end_time'>): string {
  const endDt = new Date(`${program.date}T${program.end_time || '23:59'}`);
  const expiry = new Date(endDt.getTime() + 2 * 60 * 60 * 1000);
  // If program already ended earlier in demo/testing, allow testing with explicit check-in expiry of program end + 2h
  return expiry.toISOString();
}

export function getWhatsAppShareUrl(program: Program, unit: Pick<Unit, 'name' | 'slug'>): string {
  const url = `${window.location.origin}/u/${unit.slug}/programs/${program.id}`;
  const text = [
    `*${program.title}*`,
    `Unit: ${unit.name}`,
    `Date: ${formatDateTime(program.date, program.start_time)}`,
    `Venue: ${program.venue}`,
    '',
    `Tap "I'm Coming" to RSVP & earn +5 bonus points:`,
    url,
  ].join('\n');
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function getPriorityReservedSeats(maxSeats: number | null): number {
  if (!maxSeats || maxSeats < 5) return 0;
  return Math.max(1, Math.floor(maxSeats * 0.2));
}
