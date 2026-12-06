/**
 * Subdomain routing helper for future [unit-slug].ssfhub.com support.
 * In V1, primary routing uses /u/[unit-slug], and if accessed on a unit subdomain,
 * this resolves the unit slug cleanly.
 */
export function getSubdomainUnitSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const host = window.location.hostname.toLowerCase();

  // Ignore localhost / IP addresses / Vercel preview root domains unless explicitly subdomain-prefixed
  if (host === 'localhost' || host === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    return null;
  }

  // Example: karimbam-unit.ssfhub.com -> karimbam-unit
  const parts = host.split('.');
  if (parts.length >= 3) {
    const sub = parts[0];
    if (sub && sub !== 'www' && sub !== 'app') {
      return sub;
    }
  }
  return null;
}
