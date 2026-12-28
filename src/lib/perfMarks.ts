import { afterPaint } from './idle';

/**
 * Production-safe timing for the unit open path. Read live with
 * performance.getEntriesByType('measure'). Never logs, never throws.
 * Measures: 'unit-click->shell', 'unit-click->first-section', 'unit-click->all-sections'.
 * On a direct load (no click yet) the same measures are made from navigation start with a ':direct' suffix.
 */

const CLICK = 'unit-click';
const SHELL = 'unit-shell-painted';
const FIRST = 'unit-first-section';
const ALL = 'unit-all-sections';

// A click older than this never completed its sections; later pages must not measure against it.
const STALE_CLICK_MS = 15000;
let clicked = false;
let clickedAt = 0;
let shellDone = false;
let firstDone = false;
let allDone = false;
let sections = new Set<string>();

function supported(): boolean {
  return typeof performance !== 'undefined' && typeof performance.mark === 'function';
}

function mark(name: string) {
  try {
    if (supported()) performance.mark(name);
  } catch {
    // instrumentation must never affect the app
  }
}

/** Mark `endMark` and measure it against the last click (or navigation start on direct load). */
function finish(endMark: string, label: string) {
  if (!supported()) return;
  try {
    performance.mark(endMark);
    if (clicked && performance.now() - clickedAt > STALE_CLICK_MS) clicked = false;
    if (clicked) performance.measure(`${CLICK}->${label}`, CLICK, endMark);
    else performance.measure(`${CLICK}->${label}:direct`, { start: 0, end: performance.now() });
  } catch {
    // ignore
  }
}

/** Call from a plain left click on any unit link. Starts a fresh measurement. */
export function markUnitClick(slug?: string) {
  void slug;
  clicked = true;
  clickedAt = performance.now();
  shellDone = false;
  firstDone = false;
  allDone = false;
  sections = new Set();
  mark(CLICK);
}

/** Call when the unit shell has mounted. Measures after the first paint. Returns a cancel function. */
export function markUnitShellPainted(): () => void {
  if (shellDone) return () => {};
  return afterPaint(() => {
    if (shellDone) return;
    shellDone = true;
    finish(SHELL, 'shell');
  });
}

/**
 * Call when a home section has real data (or an error). `total` is the number of sections the
 * page waits on. The first call yields 'unit-click->first-section', the call that completes the set
 * yields 'unit-click->all-sections'. Repeated calls for the same name are ignored.
 */
export function markUnitSection(name: string, total = 1) {
  if (sections.has(name)) return;
  sections.add(name);
  if (!firstDone) {
    firstDone = true;
    finish(FIRST, 'first-section');
  }
  if (!allDone && sections.size >= total) {
    allDone = true;
    finish(ALL, 'all-sections');
    // Later navigations that are not unit-link clicks must not measure against this click. Their flags stay
    // set, so nothing is measured again until the next markUnitClick resets them.
    clicked = false;
  }
}
