import { Fragment, useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from '../../hooks/useMotion';
import { canRunHeavyMotion } from '../../lib/motion';

const WORDS = ['Unit', 'Hub', 'for', 'Kerala'];
const REACH = 220;

/**
 * The hero h1. Each word has a heavier copy stacked on top whose opacity follows the pointer,
 * so the weight appears to swell without changing layout. Static text when motion is reduced.
 */
export function KineticHeadline({ className = '' }: { className?: string }) {
  const rootRef = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();
  const [capable] = useState(canRunHeavyMotion);
  const inView = useInView(rootRef);
  const live = capable && !reduced && inView;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !live) return;
    const layers = Array.from(root.querySelectorAll<HTMLElement>('[data-heavy]'));
    let raf = 0;
    let px = 0;
    let py = 0;
    const apply = () => {
      raf = 0;
      for (const el of layers) {
        const r = el.parentElement!.getBoundingClientRect();
        const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2));
        el.style.opacity = String(Math.max(0, 1 - d / REACH).toFixed(2));
      }
    };
    const move = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const leave = () => {
      for (const el of layers) el.style.opacity = '0';
    };
    document.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave, { passive: true });
    return () => {
      document.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      if (raf) cancelAnimationFrame(raf);
      leave();
    };
  }, [live]);

  return (
    <h1 ref={rootRef} className={className} aria-label="SSF Unit Hub for Kerala">
      <img
        src="/ssf-wordmark.png"
        alt=""
        width={208}
        height={88}
        decoding="async"
        className="inline-block h-[0.88em] w-auto align-[-0.08em]"
      />{' '}
      {WORDS.map((word, i) => (
        <Fragment key={word}>
        <span className="relative inline-block">
          <span aria-hidden="true">{word}</span>
          {capable && !reduced && (
            <span
              data-heavy
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 whitespace-nowrap font-extrabold"
              style={{ opacity: 0, willChange: live ? 'opacity' : undefined }}
            >
              {word}
            </span>
          )}
        </span>
        {i < WORDS.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </h1>
  );
}
