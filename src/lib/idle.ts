/**
 * Run `fn` once the browser has painted the current frame (double rAF), or on the next idle
 * period when `idle` is true. Returns a cancel function. Safe where rAF or rIC is missing.
 */
export function afterPaint(fn: () => void, idle = false): () => void {
  let cancelled = false;
  let raf1 = 0;
  let raf2 = 0;
  let idleId = 0;
  let timer = 0;
  const run = () => {
    if (!cancelled) fn();
  };
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  raf1 = requestAnimationFrame(() => {
    raf2 = requestAnimationFrame(() => {
      if (idle && win.requestIdleCallback) idleId = win.requestIdleCallback(run, { timeout: 1200 });
      else if (idle) timer = window.setTimeout(run, 60);
      else run();
    });
  });
  return () => {
    cancelled = true;
    cancelAnimationFrame(raf1);
    cancelAnimationFrame(raf2);
    if (idleId && win.cancelIdleCallback) win.cancelIdleCallback(idleId);
    if (timer) window.clearTimeout(timer);
  };
}
