const BLOCKED_HOST_SUFFIXES = [
  '.vercel.app',
  '.netlify.app',
  '.pages.dev',
  '.web.app',
  '.firebaseapp.com',
  '.onrender.com',
];

const RESERVED_SUBDOMAINS = new Set([
  'www',
  'app',
  'admin',
  'api',
  'dashboard',
  'ssfhub',
  'ssf-amanath',
  'ssf',
  'staging',
  'preview',
]);

/**
 * Subdomain routing helper for future [unit-slug].ssfhub.com support.
 * Only resolves a slug when the hostname is a direct subdomain of the
 * configured unit base domain (default: ssfhub.com), and never on hosting
 * provider domains (.vercel.app, .netlify.app, etc.) or reserved labels.
 */
export function getSubdomainUnitSlug(
  hostnameOverride?: string,
  baseDomainOverride?: string
): string | null {
  const rawHost =
    hostnameOverride ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const host = rawHost.trim().toLowerCase();
  if (!host) return null;

  // Never treat localhost, IPs, or hosting provider domains as unit subdomains
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
    BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
  ) {
    return null;
  }

  const envBase =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_UNIT_BASE_DOMAIN as string | undefined)
      : undefined;
  const baseDomain = (baseDomainOverride || envBase || 'ssfhub.com')
    .trim()
    .toLowerCase()
    .replace(/^\.+/, '');

  if (!baseDomain || host === baseDomain) return null;

  const expectedSuffix = `.${baseDomain}`;
  if (!host.endsWith(expectedSuffix)) {
    return null;
  }

  const sub = host.slice(0, -expectedSuffix.length);
  if (!sub || sub.includes('.') || RESERVED_SUBDOMAINS.has(sub)) {
    return null;
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(sub)) {
    return null;
  }

  return sub;
}
