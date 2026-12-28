// One IntersectionObserver for every Reveal on the page instead of one per element.
const callbacks = new WeakMap<Element, () => void>();
let observer: IntersectionObserver | null = null;

function getObserver() {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const cb = callbacks.get(entry.target);
          observer?.unobserve(entry.target);
          callbacks.delete(entry.target);
          cb?.();
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
  }
  return observer;
}

/** Calls `cb` once when `el` first enters the viewport. Returns a cleanup. Calls `cb` at once without IntersectionObserver. */
export function observeOnce(el: Element, cb: () => void): () => void {
  if (typeof IntersectionObserver === 'undefined') {
    cb();
    return () => undefined;
  }
  const io = getObserver();
  callbacks.set(el, cb);
  io.observe(el);
  return () => {
    io.unobserve(el);
    callbacks.delete(el);
  };
}

let halfObserver: IntersectionObserver | null = null;
const halfCallbacks = new WeakMap<Element, (visible: boolean) => void>();

/** Reports when `el` becomes at least half visible (true) or stops being so (false). Returns a cleanup. */
export function observeHalfVisible(el: Element, cb: (visible: boolean) => void): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => undefined;
  if (!halfObserver) {
    halfObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) halfCallbacks.get(entry.target)?.(entry.isIntersecting);
      },
      { threshold: 0.5 },
    );
  }
  const io = halfObserver;
  halfCallbacks.set(el, cb);
  io.observe(el);
  return () => {
    io.unobserve(el);
    halfCallbacks.delete(el);
  };
}
