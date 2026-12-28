import { onClearSwr, preloadSwr, seedSwr, swrEpoch } from '../hooks/useSwr';
import { api } from './api';
import type { Circular, LeaderboardEntry, Program, RewardItem, UnitSummary, UnitUpdate } from '../types';

/**
 * Public unit content queries: ONE key and ONE fetcher per section. The unit home page and
 * prefetchUnitContent both use these, so a prefetch and a mount can never drift apart.
 * Everything here is public data (no RSVP state, no balance, no membership).
 */
export const unitKeys = {
  programs: (unitId: string) => `unit:${unitId}:programs`,
  circulars: (unitId: string) => `unit:${unitId}:circulars`,
  updates: (unitId: string) => `unit:${unitId}:updates`,
  rewards: (unitId: string) => `unit:${unitId}:rewards`,
  leaderboard: (unitId: string, scope: 'month' | 'all') => `unit:${unitId}:leaderboard:${scope}`,
  publicUnits: () => 'public-units',
};

type Field = 'unit' | 'programs' | 'circulars' | 'updates' | 'leaderboard';

interface SessionEntry {
  savedAt: number;
  unit?: UnitSummary;
  programs?: Program[];
  circulars?: Circular[];
  updates?: UnitUpdate[];
  leaderboard?: LeaderboardEntry[];
}

const PREFIX = 'ssf:unit:v1:';
const TTL_MS = 10 * 60 * 1000;
/** While the device is offline a saved copy is better than nothing, so it is served well past the normal TTL. */
const OFFLINE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function readEntry(slug: string): SessionEntry | null {
  try {
    const raw = localStorage.getItem(PREFIX + slug);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionEntry;
    if (!parsed || typeof parsed.savedAt !== 'number') {
      localStorage.removeItem(PREFIX + slug);
      return null;
    }
    const age = Date.now() - parsed.savedAt;
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    if (age > OFFLINE_TTL_MS) {
      localStorage.removeItem(PREFIX + slug);
      return null;
    }
    // Online, an entry past the TTL is ignored but kept, so it can still serve a later offline cold start.
    if (age > TTL_MS && !offline) return null;
    return parsed;
  } catch {
    return null;
  }
}

function persist(slug: string, field: Field, data: unknown) {
  try {
    const current = readEntry(slug);
    // The savedAt of an entry is when it was first written, so the TTL bounds the age of every field.
    const next: SessionEntry = { ...(current ?? { savedAt: Date.now() }), [field]: data };
    localStorage.setItem(PREFIX + slug, JSON.stringify(next));
  } catch {
    // Quota, private mode or serialisation failure: the in-memory caches still work.
  }
}

/** Save the public summary row of a unit (called by useUnit). */
export function persistUnitRow(slug: string, unit: UnitSummary) {
  persist(slug, 'unit', unit);
}

/** Remove every saved unit payload (all slugs, or one). */
export function clearUnitSession(slug?: string) {
  try {
    if (slug) {
      localStorage.removeItem(PREFIX + slug);
      return;
    }
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  } catch {
    // Storage unavailable.
  }
}

// Any clearSwr (every write path calls it) also drops the saved payloads.
onClearSwr(() => clearUnitSession());

/**
 * Synchronously restore a unit's saved public payload into the useSwr store and return its summary row.
 * Returns null when nothing usable is saved. Callers must still revalidate.
 */
export function hydrateUnitSession(slug: string): UnitSummary | null {
  const entry = readEntry(slug);
  const unit = entry?.unit;
  if (!entry || !unit?.id) return null;
  if (entry.programs) seedSwr(unitKeys.programs(unit.id), entry.programs);
  if (entry.circulars) seedSwr(unitKeys.circulars(unit.id), entry.circulars);
  if (entry.updates) seedSwr(unitKeys.updates(unit.id), entry.updates);
  if (entry.leaderboard) seedSwr(unitKeys.leaderboard(unit.id, 'month'), entry.leaderboard);
  return unit;
}

interface UnitRef {
  id: string;
  slug: string;
}

export interface UnitQuery<T> {
  key: string;
  fetch: () => Promise<T>;
}

/** Key and fetcher for each unit home section. FEAT-003 can give each one its own useSwr. */
export function unitHomeQueries(unit: UnitRef) {
  const { id, slug } = unit;
  const saving = <T>(field: Field, p: Promise<T>) => {
    const startedAt = swrEpoch();
    // A write (clearSwr) while the request was in flight makes its result stale: do not save it.
    return p.then((d) => (swrEpoch() === startedAt && persist(slug, field, d), d));
  };
  return {
    programs: {
      key: unitKeys.programs(id),
      fetch: () => saving('programs', api.listProgramsForUnit(id)),
    } as UnitQuery<Program[]>,
    circulars: {
      key: unitKeys.circulars(id),
      fetch: () => saving('circulars', api.getCircularsForUnit(id)),
    } as UnitQuery<Circular[]>,
    updates: {
      key: unitKeys.updates(id),
      fetch: () => saving('updates', api.getUpdatesForUnit(id)),
    } as UnitQuery<UnitUpdate[]>,
    leaderboard: {
      key: unitKeys.leaderboard(id, 'month'),
      fetch: () => saving('leaderboard', api.getLeaderboard(id, 'month')),
    } as UnitQuery<LeaderboardEntry[]>,
    // Public reward catalogue only. The member's balance is private and is never stored here.
    rewards: {
      key: unitKeys.rewards(id),
      fetch: () => api.getRewardItems(id),
    } as UnitQuery<RewardItem[]>,
  };
}

/** Start every home section request (shared with a later mount through preloadSwr). Resolves when all settle; never rejects. */
export function preloadUnitHome(unit: UnitRef): Promise<void> {
  const q = unitHomeQueries(unit);
  const sections = [q.programs, q.circulars, q.updates, q.leaderboard, q.rewards] as UnitQuery<unknown>[];
  return Promise.allSettled(sections.map((section) => preloadSwr(section.key, section.fetch))).then(() => undefined);
}
