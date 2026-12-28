import { getCachedUnit, loadUnitShared, prefetchUnit } from '../hooks/useUnit';
import { afterPaint } from './idle';
import { observeHalfVisible } from './sharedObserver';
import { preloadUnitHome } from './unitQueries';

/** A route chunk loader that shares one import and remembers the loaded module, so a route can render it without suspending. */
export interface Chunk<M> {
  (): Promise<M>;
  peek: () => M | undefined;
}

function chunk<M>(load: () => Promise<M>): Chunk<M> {
  let promise: Promise<M> | undefined;
  let loaded: M | undefined;
  const fn = () => {
    if (!promise) {
      promise = load().then(
        (m) => {
          loaded = m;
          return m;
        },
        (err) => {
          promise = undefined;
          throw err;
        },
      );
    }
    return promise;
  };
  return Object.assign(fn, { peek: () => loaded });
}

/** Dynamic imports for every route chunk. App.tsx lazy-loads through these, so a prefetch and a render share one request. */
export const routeChunks = {
  unitLayout: chunk(() => import('../components/UnitLayout')),
  unitHome: chunk(() => import('../pages/unit/UnitHomePage')),
  unitPrograms: chunk(() => import('../pages/unit/UnitProgramsPage')),
  unitProgramDetail: chunk(() => import('../pages/unit/UnitProgramDetailPage')),
  unitCirculars: chunk(() => import('../pages/unit/UnitCircularsPage')),
  unitCalendar: chunk(() => import('../pages/unit/UnitCalendarPage')),
  unitLeaderboard: chunk(() => import('../pages/unit/UnitLeaderboardPage')),
  unitMembers: chunk(() => import('../pages/unit/UnitMembersPage')),
  unitAdmin: chunk(() => import('../pages/unit/UnitAdminPage')),
  login: chunk(() => import('../pages/auth/LoginPage')),
  signup: chunk(() => import('../pages/auth/SignupPage')),
  forgot: chunk(() => import('../pages/auth/ForgotPasswordPage')),
  reset: chunk(() => import('../pages/auth/ResetPasswordPage')),
  createUnit: chunk(() => import('../pages/CreateUnitPage')),
  dashboard: chunk(() => import('../pages/DashboardPage')),
  certificate: chunk(() => import('../pages/CertificatePage')),
  platformAdmin: chunk(() => import('../pages/PlatformAdminPage')),
};

let warmed = false;
let siblingsWarmed = false;

/** The other unit tabs, warmed once after a unit was clicked or hovered so tab switches never suspend. */
function warmUnitTabs() {
  if (siblingsWarmed) return;
  siblingsWarmed = true;
  afterPaint(() => {
    for (const load of [
      routeChunks.unitCirculars,
      routeChunks.unitLeaderboard,
      routeChunks.unitCalendar,
      routeChunks.unitMembers,
      routeChunks.unitProgramDetail,
    ]) {
      void load().catch(() => undefined);
    }
  }, true);
}

/**
 * Warm the unit page chunks (the home tab first, then its siblings) and, when a slug is known,
 * the unit data. Cheap to call repeatedly from pointer or focus handlers.
 */
export function prefetchUnitRoutes(slug?: string, content = true) {
  if (slug) {
    prefetchUnit(slug);
    if (content) void prefetchUnitContent(slug);
    warmUnitTabs();
  }
  if (warmed) return;
  warmed = true;
  void routeChunks.unitLayout().catch(() => undefined);
  void routeChunks.unitHome().catch(() => {
    warmed = false;
  });
  void routeChunks.unitPrograms().catch(() => undefined);
}

/**
 * Warm the data the unit home page shows: the unit row plus programs, circulars, updates and the monthly
 * leaderboard, through the same keys and fetchers the page uses (see unitQueries). Works for units that were
 * only seeded from the directory. Never loads per-program RSVPs or private balances.
 */
export function prefetchUnitContent(slug: string): Promise<boolean> {
  const cached = getCachedUnit(slug);
  if (cached) {
    // The directory row is enough to start every section; the full row revalidates quietly (no-op while fresh).
    prefetchUnit(slug);
    return preloadUnitHome(cached).then(() => true, () => false);
  }
  return loadUnitShared(slug)
    .then((unit) => (unit ? preloadUnitHome(unit).then(() => true) : false))
    .catch(() => false);
}

const INTENT_DWELL_MS = 60;
const MAX_INTENT_PREFETCH = 8;
let intentStarted = 0;
const intentDone = new Set<string>();
// Dwell timers live at module level so a re-render that rebuilds the props cannot orphan one.
const intentTimers = new Map<string, number>();

function cancelIntent(slug: string) {
  const t = intentTimers.get(slug);
  if (t !== undefined) window.clearTimeout(t);
  intentTimers.delete(slug);
}

/** Start counting the intent budget afresh, for example on entering the unit directory. */
export function resetIntentBudget() {
  intentStarted = 0;
}

function runIntent(slug: string) {
  intentDone.add(slug);
  intentStarted += 1;
  void prefetchUnitContent(slug).then((ok) => {
    // A failed warm gives its budget back and may be retried on the next hover.
    if (!ok) {
      intentDone.delete(slug);
      intentStarted = Math.max(0, intentStarted - 1);
    }
  });
  prefetchUnitRoutes(slug, false);
}

/**
 * Props that warm a unit on pointer or keyboard intent. Hover waits 60ms so a sweep over cards starts nothing,
 * each unit is warmed once, at most 8 hover warms per visit to the directory (the budget resets there), and never on
 * data saver or slow connections. Pressing the pointer down warms at once (a click is certain to follow), whatever the budget.
 */
export function unitIntentProps(slug: string) {
  const cancel = () => cancelIntent(slug);
  const start = () => {
    cancel();
    if (intentDone.has(slug) || intentStarted >= MAX_INTENT_PREFETCH || slowConnection()) return;
    intentTimers.set(
      slug,
      window.setTimeout(() => {
        intentTimers.delete(slug);
        if (intentDone.has(slug) || intentStarted >= MAX_INTENT_PREFETCH) return;
        runIntent(slug);
      }, INTENT_DWELL_MS),
    );
  };
  return {
    onPointerEnter: (e: { pointerType?: string }) => {
      if (e.pointerType !== 'touch') start();
    },
    onPointerLeave: cancel,
    onPointerDown: () => {
      cancel();
      if (!intentDone.has(slug)) runIntent(slug);
    },
    onFocus: start,
    onBlur: cancel,
  };
}

// Viewport prefetch for every device: a card that stays on screen is almost certainly about to be read.
// At most 2 units load at once and 8 per page load.
const MAX_VIEWPORT_PREFETCH = 8;
const MAX_CONCURRENT_UNITS = 2;
const DWELL_MS = 150;
const waiting: string[] = [];
const queued = new Set<string>();
let startedCount = 0;
let activeCount = 0;

function slowConnection() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return Boolean(c?.saveData) || ['slow-2g', '2g', '3g'].includes(c?.effectiveType ?? '');
}

function drainViewportQueue() {
  while (activeCount < MAX_CONCURRENT_UNITS && waiting.length && startedCount < MAX_VIEWPORT_PREFETCH) {
    const slug = waiting.shift() as string;
    startedCount += 1;
    activeCount += 1;
    afterPaint(() => {
      void prefetchUnitContent(slug)
        .then((ok) => {
          // A failed warm may be retried when the card is seen again.
          if (!ok) {
            queued.delete(slug);
            startedCount = Math.max(0, startedCount - 1);
          }
        })
        .finally(() => {
          activeCount -= 1;
          drainViewportQueue();
        });
    });
  }
}

function enqueueViewport(slug: string) {
  if (queued.has(slug) || intentDone.has(slug) || startedCount >= MAX_VIEWPORT_PREFETCH) return;
  queued.add(slug);
  waiting.push(slug);
  drainViewportQueue();
}

/**
 * Queue a content prefetch for a unit card once it has been at least half visible for 150ms.
 * Skipped on data saver or slow connections. Returns a cleanup.
 */
export function observeUnitCardPrefetch(el: Element, slug: string): () => void {
  if (slowConnection()) return () => undefined;
  let timer = 0;
  const stop = observeHalfVisible(el, (visible) => {
    window.clearTimeout(timer);
    if (!visible || queued.has(slug) || startedCount >= MAX_VIEWPORT_PREFETCH) return;
    timer = window.setTimeout(() => enqueueViewport(slug), DWELL_MS);
  });
  return () => {
    window.clearTimeout(timer);
    stop();
  };
}

const cardRefs = new Map<string, (el: Element | null) => (() => void) | undefined>();

/**
 * Ref callback for a unit card anchor. One function per slug, so a re-render keeps the same ref and the observer
 * (and its dwell timer) is not torn down and rebuilt on every render of the directory.
 */
export function unitCardRef(slug: string) {
  let ref = cardRefs.get(slug);
  if (!ref) {
    ref = (el) => (el ? observeUnitCardPrefetch(el, slug) : undefined);
    cardRefs.set(slug, ref);
  }
  return ref;
}

/** Warm the first cards of the directory once the browser is idle, because most visitors open one near the top. */
export function warmTopUnits(slugs: string[], count = 2): () => void {
  if (slowConnection() || slugs.length === 0) return () => undefined;
  return afterPaint(() => {
    for (const slug of slugs.slice(0, count)) enqueueViewport(slug);
  }, true);
}
