import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { prefersReducedMotion } from '../../lib/motion';

export interface StorySlide {
  id: string;
  /** Short name used in the slide's accessible label. */
  label: string;
  content: ReactNode;
}

/**
 * Horizontal scroll-snap carousel with segmented progress and previous/next buttons.
 * Native scrolling is untouched, so vertical page scroll and browser back-swipe still work.
 */
export function StoryCards({ label, slides }: { label: string; slides: StorySlide[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const headingId = useId();
  const count = slides.length;

  const onScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    setIndex(Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth))));
  }, [count]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [onScroll]);

  const go = (to: number) => {
    const el = trackRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(count - 1, to));
    el.scrollTo({ left: next * el.clientWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(index + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(index - 1);
    }
  };

  const btn =
    'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ssf-border bg-white text-ssf-ink transition hover:bg-ssf-subtle disabled:opacity-40 disabled:hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ssf-green';

  return (
    <div className="w-full min-w-0 max-w-full" role="region" aria-roledescription="carousel" aria-label={label} id={headingId}>
      <div
        ref={trackRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="scrollbar-none flex w-full min-w-0 max-w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ssf-green"
      >
        {slides.map((s, i) => (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${s.label}, ${i + 1} of ${count}`}
            className="w-full min-w-0 shrink-0 basis-full snap-center snap-always"
          >
            {s.content}
          </div>
        ))}
      </div>
      {count > 1 && (
        <div className="mt-3 flex items-center gap-3">
          <button type="button" className={btn} aria-label="Previous" disabled={index === 0} onClick={() => go(index - 1)}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="flex min-w-0 flex-1 gap-1.5" aria-hidden="true">
            {slides.map((s, i) => (
              <span key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-ssf-subtle">
                <span
                  className="ssf-story-seg block h-full w-full origin-left bg-ssf-green"
                  style={{ transform: `scaleX(${i <= index ? 1 : 0})` }}
                />
              </span>
            ))}
          </div>
          <button type="button" className={btn} aria-label="Next" disabled={index === count - 1} onClick={() => go(index + 1)}>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
