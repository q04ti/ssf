import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { prefersReducedMotion } from '../lib/motion';

/** Tracks the prefers-reduced-motion media query, including live changes. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/** True while the tab is visible. */
export function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  return visible;
}

export interface InViewOptions {
  /** Stop observing after the first time the element is seen. */
  once?: boolean;
  rootMargin?: string;
  threshold?: number;
}

/**
 * Reports whether the referenced element intersects the viewport.
 * Without IntersectionObserver support it reports true so content is never hidden.
 */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  { once = false, rootMargin = '0px', threshold = 0 }: InViewOptions = {},
): boolean {
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((e) => e.isIntersecting);
        if (hit) {
          setInView(true);
          if (once) io.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin, threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, once, rootMargin, threshold]);
  return inView;
}

export interface RafLoopOptions {
  /** Maximum frames per second. Default 30. */
  fps?: number;
  /** When false the loop is stopped. Default true. */
  active?: boolean;
}

/**
 * Runs `fn(timeMs, deltaMs)` on requestAnimationFrame, capped at `fps`.
 * Pauses automatically while the document is hidden and when `active` is false.
 */
export function useRafLoop(fn: (time: number, delta: number) => void, { fps = 30, active = true }: RafLoopOptions = {}) {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const visible = usePageVisible();
  const run = active && visible;

  useEffect(() => {
    if (!run || typeof requestAnimationFrame === 'undefined') return;
    const interval = 1000 / Math.max(1, fps);
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const delta = now - last;
      if (delta < interval) return;
      // Keep the phase steady so the cap does not drift below the target rate.
      last = now - (delta % interval);
      fnRef.current(now, delta);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, fps]);
}
