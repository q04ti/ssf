import { useEffect, useRef, useState } from 'react';
import { useInView } from '../../hooks/useMotion';
import { canRunHeavyMotion } from '../../lib/motion';

/**
 * Quiet unit-coloured wash behind the page, plus an oversized outline word that
 * drifts slightly while scrolling. Decorative only. Uses the unit accent variables.
 * Motion runs only when the device can afford it and the element is on screen.
 */
export function MoodBackground({ word }: { word: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const inView = useInView(rootRef);
  const [heavy] = useState(canRunHeavyMotion);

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
      className="ssf-mood pointer-events-none absolute inset-x-0 top-0 -z-10 h-[75vh] overflow-hidden"
    >
      <div className="ssf-mood-wash absolute -inset-[10%]" />
      <span
        ref={wordRef}
        className="ssf-mood-word absolute -right-4 top-24 select-none whitespace-nowrap text-[28vw] font-extrabold leading-none sm:text-[18rem]"
      >
        {word}
      </span>
    </div>
  );
}
