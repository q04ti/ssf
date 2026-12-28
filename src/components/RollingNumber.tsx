import { useEffect, useRef, useState } from 'react';
import { useInView } from '../hooks/useMotion';
import { useCanRunHeavyMotion } from '../lib/motion';

const DURATION_MS = 700;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Number that rolls from its previous value to the new one while on screen.
 * The final value is always in the DOM for assistive tech and reserves width, so layout never shifts.
 * Shows the value directly under reduced motion or on low-end devices.
 */
export function RollingNumber({ value, className = '' }: { value: number; className?: string }) {
  const animate = useCanRunHeavyMotion();
  const rootRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(rootRef);
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);

  useEffect(() => {
    if (!animate || !inView || shownRef.current === value || typeof requestAnimationFrame === 'undefined') {
      shownRef.current = value;
      setShown(value);
      return;
    }
    const from = shownRef.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / DURATION_MS);
      const v = p >= 1 ? value : Math.round(from + (value - from) * easeOut(p));
      shownRef.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animate, inView, value]);

  return (
    <span ref={rootRef} className={`inline-grid tabular-nums ${className}`}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">
        {value}
      </span>
      <span aria-hidden="true" className="col-start-1 row-start-1 text-right">
        {animate && inView ? shown : value}
      </span>
    </span>
  );
}
