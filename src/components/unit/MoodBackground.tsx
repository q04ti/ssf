import { useEffect, useRef } from 'react';
import { useInView } from '../../hooks/useMotion';
import { useAfterPaint } from '../../hooks/useAfterPaint';
import { useCanRunHeavyMotion } from '../../lib/motion';

/**
 * Quiet unit-coloured wash behind the page, plus an oversized outline word that
 * drifts slightly while scrolling. Decorative only. Uses the unit accent variables.
 * Motion runs only when the device can afford it and the element is on screen.
 */
export function MoodBackground({ word }: { word: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(rootRef);
  // The static tint renders at once; the outline word and its scroll drift wait until the page is idle.
  const idle = useAfterPaint(true);
  const heavy = useCanRunHeavyMotion() && idle;

  useEffect(() => {
    const el = wordRef.current;
    if (!heavy || !el) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      el.style.transform = `translate3d(0, ${Math.min(window.scrollY, 1200) * -0.12}px, 0)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [heavy]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-motion={heavy && inView ? 'on' : 'off'}
      style={{
        WebkitMaskImage: 'linear-gradient(to bottom, black 45%, transparent 100%)',
        maskImage: 'linear-gradient(to bottom, black 45%, transparent 100%)',
      }}
      className="ssf-mood pointer-events-none absolute inset-x-0 top-0 -z-10 h-[calc(75vh+var(--nav-h,0px))] overflow-hidden"
    >
      <div className="ssf-mood-wash absolute -inset-[10%]" />
      {idle && (
        <span
          ref={wordRef}
          className="ssf-mood-word absolute -right-4 top-[calc(6rem+var(--nav-h,0px))] select-none whitespace-nowrap text-[28vw] font-extrabold leading-none sm:text-[18rem]"
        >
          {word}
        </span>
      )}
    </div>
  );
}
