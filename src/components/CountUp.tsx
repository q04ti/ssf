import { useEffect, useRef, useState } from 'react';
import { useReducedMotionLive } from '../lib/motion';

const DURATION_MS = 1200;

const supported = typeof IntersectionObserver !== 'undefined' && typeof requestAnimationFrame !== 'undefined';

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

// Play keys that already ran this session, so remounting components (unit tab changes) show the value directly.
const played = new Set<string>();

/** Counts from 0 to `value` once, when first scrolled into view. With `playKey`, only the first mount per session animates. */
export function CountUp({ value, playKey }: { value: number; playKey?: string }) {
  const reduced = useReducedMotionLive();
  const [alreadyPlayed] = useState(() => !!(playKey && played.has(playKey)));
  const animate = supported && !reduced && !alreadyPlayed;
  const [shown, setShown] = useState(0);
  const [visible, setVisible] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const shownRef = useRef(0);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!animate || !el) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setVisible(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [animate]);

  useEffect(() => {
    if (!animate || !visible) return;
    if (playKey) played.add(playKey);
    const from = startedRef.current ? shownRef.current : 0;
    const full = !startedRef.current;
    startedRef.current = true;
    const duration = full ? DURATION_MS : DURATION_MS / 2;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const v = p >= 1 ? value : Math.round(from + (value - from) * easeOut(p));
      shownRef.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animate, visible, value, playKey]);

  return (
    <span ref={rootRef} className="inline-grid">
      <span className="sr-only">{value}</span>
      {/* Invisible final value reserves the width so digits never shift layout. */}
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        {value}
      </span>
      <span aria-hidden="true" className="col-start-1 row-start-1">
        {animate ? shown : value}
      </span>
    </span>
  );
}
