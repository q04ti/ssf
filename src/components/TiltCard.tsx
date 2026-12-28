import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { canRunHeavyMotion } from '../lib/motion';

const MAX_DEG = 6;

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  /** Follow the phone's orientation. The parent enables this after the user taps a button. */
  orientation?: boolean;
}

/**
 * Tilts toward the mouse pointer or the phone orientation, with a light sheen.
 * Transform and opacity only. Renders a plain wrapper under reduced motion or on low-end devices.
 */
export function TiltCard({ children, className = '', orientation = false }: TiltCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLSpanElement>(null);
  const [enabled] = useState(canRunHeavyMotion);
  const frame = useRef(0);

  const apply = (nx: number, ny: number, active: boolean) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const tilt = tiltRef.current;
      const sheen = sheenRef.current;
      if (!tilt || !sheen) return;
      tilt.style.transform = active
        ? `perspective(700px) rotateX(${(-ny * MAX_DEG).toFixed(2)}deg) rotateY(${(nx * MAX_DEG).toFixed(2)}deg)`
        : '';
      sheen.style.opacity = active ? '1' : '0';
      sheen.style.transform = `translateX(${(nx * 60).toFixed(1)}%)`;
    });
  };

  useEffect(() => {
    if (!enabled || !orientation) return;
    const el = rootRef.current;
    if (!el) return;
    let visible = true;
    const io =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => {
            visible = entries.some((e) => e.isIntersecting);
            if (!visible) apply(0, 0, false);
          });
    io?.observe(el);
    const onOrient = (e: DeviceOrientationEvent) => {
      if (!visible || document.hidden || e.beta == null || e.gamma == null) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 30));
      const ny = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      apply(nx, ny, true);
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => {
      window.removeEventListener('deviceorientation', onOrient);
      io?.disconnect();
      cancelAnimationFrame(frame.current);
    };
    // apply only touches refs, so it is stable in effect terms.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, orientation]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  if (!enabled) return <div className={className}>{children}</div>;

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    apply(((e.clientX - rect.left) / rect.width - 0.5) * 2, ((e.clientY - rect.top) / rect.height - 0.5) * 2, true);
  };
  const onLeave = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') apply(0, 0, false);
  };

  return (
    <div ref={rootRef} className={className} onPointerMove={onMove} onPointerLeave={onLeave}>
      <div ref={tiltRef} className="relative transition-transform duration-200 ease-out will-change-transform">
        {children}
        <span
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-lg opacity-0 transition-opacity duration-200"
          style={{ background: 'linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.55) 50%, transparent 65%)' }}
        />
      </div>
    </div>
  );
}
