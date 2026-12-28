import { Fragment, useEffect, useRef } from 'react';
import { useInView, usePageVisible } from '../../hooks/useMotion';
import { useCanRunHeavyMotion, useReducedMotionLive } from '../../lib/motion';

const WORDS = ['Unit', 'Hub', 'for', 'Kerala'];
const REACH = 240;
const REST_WGHT = 700;
const PEAK_WGHT = 900;
const EASE = 0.18;
const FONT = "'Inter Var', Inter, ui-sans-serif, system-ui, sans-serif";

/**
 * The hero h1. Inter Variable (self-hosted, family 'Inter Var') is used for this headline only.
 * Each word's wght axis follows the pointer or finger: the nearer it is, the heavier the word.
 * Every word stacks an invisible copy at the heaviest weight in the same grid cell, so the word
 * always occupies its widest width and nothing shifts. Updates run in requestAnimationFrame and
 * write only font-variation-settings. The loop stops when settled, off screen, or the tab is hidden.
 * Reduced motion, low-end devices and data saver get plain static text at the resting weight.
 */
export function KineticHeadline({ className = '' }: { className?: string }) {
  const rootRef = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotionLive();
  const capable = useCanRunHeavyMotion();
  const inView = useInView(rootRef);
  const visible = usePageVisible();
  const animated = capable && !reduced;
  const live = animated && inView && visible;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !live) return;
    const words = Array.from(root.querySelectorAll<HTMLElement>('[data-word]'));
    const current = words.map(() => REST_WGHT);
    const target = words.map(() => REST_WGHT);
    let raf = 0;
    let px = 0;
    let py = 0;
    let hasPointer = false;

    const retarget = () => {
      words.forEach((el, i) => {
        if (!hasPointer) {
          target[i] = REST_WGHT;
          return;
        }
        const r = el.getBoundingClientRect();
        const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2));
        const t = Math.max(0, 1 - d / REACH);
        target[i] = REST_WGHT + (PEAK_WGHT - REST_WGHT) * t * t * (3 - 2 * t);
      });
    };

    const tick = () => {
      raf = 0;
      let settled = true;
      words.forEach((el, i) => {
        const diff = target[i] - current[i];
        if (Math.abs(diff) < 1) current[i] = target[i];
        else {
          current[i] += diff * EASE;
          settled = false;
        }
        el.style.fontVariationSettings = `'wght' ${current[i].toFixed(0)}`;
      });
      if (!settled) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const move = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      hasPointer = true;
      retarget();
      kick();
    };
    const release = () => {
      hasPointer = false;
      retarget();
      kick();
    };
    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerdown', move, { passive: true });
    document.addEventListener('pointerup', release, { passive: true });
    document.addEventListener('pointercancel', release, { passive: true });
    document.documentElement.addEventListener('pointerleave', release, { passive: true });
    return () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerdown', move);
      document.removeEventListener('pointerup', release);
      document.removeEventListener('pointercancel', release);
      document.documentElement.removeEventListener('pointerleave', release);
      if (raf) cancelAnimationFrame(raf);
      for (const el of words) el.style.fontVariationSettings = `'wght' ${REST_WGHT}`;
    };
  }, [live]);

  return (
    <h1
      ref={rootRef}
      className={className}
      aria-label="SSF Unit Hub for Kerala"
      style={{ fontFamily: FONT, fontWeight: REST_WGHT }}
    >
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
          {animated ? (
            <span className="inline-grid align-baseline" aria-hidden="true">
              <span
                data-word
                className="whitespace-nowrap [grid-area:1/1]"
                style={{ fontVariationSettings: `'wght' ${REST_WGHT}` }}
              >
                {word}
              </span>
              <span
                className="invisible whitespace-nowrap [grid-area:1/1]"
                style={{ fontVariationSettings: `'wght' ${PEAK_WGHT}` }}
              >
                {word}
              </span>
            </span>
          ) : (
            <span aria-hidden="true">{word}</span>
          )}
          {i < WORDS.length - 1 ? ' ' : ''}
        </Fragment>
      ))}
    </h1>
  );
}
