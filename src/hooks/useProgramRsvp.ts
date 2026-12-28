import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { afterPaint } from '../lib/idle';
import { observeOnce } from '../lib/sharedObserver';
import { onClearSwr } from './useSwr';

export interface ProgramRsvpInfo {
  rsvp_count: number;
  user_rsvp_status: 'going' | null;
}

interface Entry {
  info?: ProgramRsvpInfo;
  /** The cached value is out of date; a mounted hook refetches it and keeps showing the old value meanwhile. */
  stale: boolean;
  loading: boolean;
  /** The last fetch failed and there is no value to show. Cleared by retry(). */
  failed?: boolean;
}

// RSVP counts come from one get_program_attendees_public call per program, so they are fetched lazily
// per card (after first paint, only when visible, three at a time) instead of with the program list.
const entries = new Map<string, Entry>();
const listeners = new Set<() => void>();
const MAX_IN_FLIGHT = 3;
let running = 0;
const queue: Array<() => void> = [];

const keyFor = (uid: string | undefined, programId: string) => `rsvp:${uid ?? 'anon'}:${programId}`;

function emit() {
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

function pump() {
  while (running < MAX_IN_FLIGHT && queue.length) {
    running += 1;
    queue.shift()?.();
  }
}

function request(key: string, programId: string) {
  const current = entries.get(key);
  if (current?.loading) return;
  entries.set(key, { info: current?.info, stale: false, loading: true });
  emit();
  queue.push(() => {
    api
      .getProgramRsvpInfo(programId, true)
      // An invalidation that arrived while this request was in flight keeps the entry stale, so it refetches.
      .then((info) => entries.set(key, { info, stale: entries.get(key)?.stale ?? false, loading: false }))
      .catch(() =>
        // A failed fetch must not read as "not going". Keep the old value if there is one, otherwise mark it failed.
        entries.set(key, {
          info: current?.info,
          stale: false,
          loading: false,
          failed: current?.info === undefined,
        }),
      )
      .finally(() => {
        running -= 1;
        emit();
        pump();
      });
  });
  pump();
}

/** Mark one program's cached RSVP info stale (after an RSVP toggle). Mounted cards refetch and keep the old value until then. */
export function invalidateProgramRsvp(programId: string) {
  const suffix = `:${programId}`;
  for (const [k, e] of entries) {
    if (k.endsWith(suffix)) entries.set(k, { ...e, stale: true });
  }
  emit();
}

// clearSwr() runs after every write, so counts refresh too.
onClearSwr(() => {
  for (const [k, e] of entries) entries.set(k, { ...e, stale: true });
  emit();
});

interface Options {
  enabled?: boolean;
  /** Wait until the element given to `ref` is on screen before fetching. */
  gated?: boolean;
  /** Request as soon as possible instead of waiting for idle time (for a sheet the user just opened). */
  immediate?: boolean;
}

/** RSVP count and own status for one program. `info` is undefined until the first result. */
export function useProgramRsvp(programId: string | undefined, { enabled = true, gated = false, immediate = false }: Options = {}) {
  const { user, loading: authLoading } = useAuth();
  const key = programId ? keyFor(user?.id, programId) : null;
  const entry = useSyncExternalStore(
    subscribe,
    () => (key ? entries.get(key) : undefined),
    () => undefined,
  );
  const [seen, setSeen] = useState(!gated);
  const [el, setEl] = useState<Element | null>(null);
  const ref = useCallback((node: Element | null) => setEl(node), []);

  useEffect(() => {
    if (!gated || seen || !el) return;
    return observeOnce(el, () => setSeen(true));
  }, [gated, seen, el]);

  const needs = !entry || entry.stale;
  const idle = !entry?.loading;
  useEffect(() => {
    if (!key || !programId || !enabled || authLoading || !seen || !needs || !idle) return;
    if (immediate) {
      request(key, programId);
      return;
    }
    return afterPaint(() => request(key, programId), true);
  }, [key, programId, enabled, authLoading, immediate, seen, needs, idle]);

  const retry = useCallback(() => {
    if (!key) return;
    const e = entries.get(key);
    entries.set(key, { ...e, stale: true, loading: false, failed: false });
    emit();
  }, [key]);

  const failed = Boolean(entry?.failed) && entry?.info === undefined;
  return { info: entry?.info, loading: entry?.info === undefined && !failed, failed, retry, ref };
}
