import { getCachedUnit, loadUnitShared, prefetchUnit } from '../hooks/useUnit';
import { afterPaint } from './idle';
import { observeHalfVisible } from './sharedObserver';
import { preloadUnitHome } from './unitQueries';

/** Dynamic imports for every route chunk. App.tsx lazy-loads through these, so a prefetch and a render share one request. */
export const routeChunks = {
  unitHome: () => import('../pages/unit/UnitHomePage'),
  unitPrograms: () => import('../pages/unit/UnitProgramsPage'),
  unitProgramDetail: () => import('../pages/unit/UnitProgramDetailPage'),
  unitCirculars: () => import('../pages/unit/UnitCircularsPage'),
  unitCalendar: () => import('../pages/unit/UnitCalendarPage'),
  unitLeaderboard: () => import('../pages/unit/UnitLeaderboardPage'),
  unitMembers: () => import('../pages/unit/UnitMembersPage'),
  unitAdmin: () => import('../pages/unit/UnitAdminPage'),
  login: () => import('../pages/auth/LoginPage'),
  signup: () => import('../pages/auth/SignupPage'),
  forgot: () => import('../pages/auth/ForgotPasswordPage'),
  reset: () => import('../pages/auth/ResetPasswordPage'),
  createUnit: () => import('../pages/CreateUnitPage'),
  dashboard: () => import('../pages/DashboardPage'),
  certificate: () => import('../pages/CertificatePage'),
  platformAdmin: () => import('../pages/PlatformAdminPage'),
};

let warmed = false;

/**
 * Warm the unit page chunks (the home tab first, then its siblings) and, when a slug is known,
 * the unit data. Cheap to call repeatedly from pointer or focus handlers.
 */
export function prefetchUnitRoutes(slug?: string, content = true) {
  if (slug) {
    prefetchUnit(slug);
    if (content) void prefetchUnitContent(slug);
  }
  if (warmed) return;
  warmed = true;
  void routeChunks.unitHome().catch(() => {
    warmed = false;
  });
  void routeChunks.unitPrograms().catch(() => undefined);
}

/**
 * Warm the data the unit home page shows: the unit row plus programs, circulars, updates and the monthly
 * leaderboard, through the same keys and fetchers the page uses (see unitQueries). Works for units that were
 * only seeded from the directory. Never loads per-program RSVPs, rewards or private balances.
 */
export function prefetchUnitContent(slug: string): Promise<boolean> {
  const cached = getCachedUnit(slug);
  if (cached) return preloadUnitHome(cached).then(() => true, () => false);
  return loadUnitShared(slug)
    .then((unit) => (unit ? preloadUnitHome(unit).then(() => true) : false))
    .catch(() => false);
}

const INTENT_DWELL_MS = 120;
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

/**
 * Props that warm a unit on pointer or keyboard intent. Hover waits 120ms so a sweep over cards starts nothing,
 * each unit is warmed once, at most 8 units per visit to the directory (the budget resets there), and never on data saver or slow connections.
 * There is no touchstart or pointerdown trigger: those fire when a scroll begins (touch devices use viewport prefetch).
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
      }, INTENT_DWELL_MS),
    );
  };
  return {
    onPointerEnter: (e: { pointerType?: string }) => {
      if (e.pointerType !== 'touch') start();
    },
    onPointerLeave: cancel,
    onFocus: start,
    onBlur: cancel,
  };
}

// Viewport prefetch for touch devices, where there is no hover. At most 2 units load at once and 6 per page load.
const MAX_VIEWPORT_PREFETCH = 6;
const MAX_CONCURRENT_UNITS = 2;
const DWELL_MS = 300;
const waiting: string[] = [];
const queued = new Set<string>();
let startedCount = 0;
let activeCount = 0;

function slowConnection() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return Boolean(c?.saveData) || ['slow-2g', '2g', '3g'].includes(c?.effectiveType ?? '');
}

function isCoarsePointer() {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

function drainViewportQueue() {
  while (activeCount < MAX_CONCURRENT_UNITS && waiting.length && startedCount < MAX_VIEWPORT_PREFETCH) {
    const slug = waiting.shift() as string;
    startedCount += 1;
    activeCount += 1;
    afterPaint(() => {
      void prefetchUnitContent(slug).finally(() => {
        activeCount -= 1;
        drainViewportQueue();
      });
    }, true);
  }
}

/**
 * On touch devices, queue a content prefetch for a unit card once it has been at least half visible for 300ms.
 * Skipped on fine pointers (hover covers them) and on data saver or slow connections. Returns a cleanup.
 */
export function observeUnitCardPrefetch(el: Element, slug: string): () => void {
  if (!isCoarsePointer() || slowConnection()) return () => undefined;
  let timer = 0;
  const stop = observeHalfVisible(el, (visible) => {
    window.clearTimeout(timer);
    if (!visible || queued.has(slug) || startedCount >= MAX_VIEWPORT_PREFETCH) return;
    timer = window.setTimeout(() => {
      if (queued.has(slug)) return;
      queued.add(slug);
      waiting.push(slug);
      drainViewportQueue();
    }, DWELL_MS);
  });
  return () => {
    window.clearTimeout(timer);
    stop();
  };
}
