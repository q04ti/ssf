import { ArrowDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { haptic, prefersReducedMotion } from '../lib/motion';
import { requestRefresh } from '../lib/refresh';

const THRESHOLD = 70;
const MAX_TRAVEL = 72;
const HOLD_MS = 900;

type Phase = 'idle' | 'pull' | 'ready' | 'refreshing';

/**
 * Touch-only pull to refresh at the very top of the page. Listeners are passive and never call
 * preventDefault, so native scrolling is untouched. The indicator moves with transform and opacity only.
 * While enabled, html[data-ptr] sets overscroll-behavior-y: contain so the browser's own
 * pull-to-refresh does not fire as well. A refresh is a requestRefresh() event that pages subscribe to.
 */
export function PullToRefresh({ enabled }: { enabled: boolean }) {
  const [phase, setPhase] = useState<Phase>('idle');
  const holderRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<Phase>('idle');

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.dataset.ptr = '1';
    const holder = holderRef.current;
    const ring = ringRef.current;
    if (!holder || !ring) return;

    let tracking = false;
    let pulling = false;
    let startX = 0;
    let startY = 0;
    let pull = 0;
    let raf = 0;
    let timer = 0;

    const setPhaseBoth = (next: Phase) => {
      if (phaseRef.current === next) return;
      phaseRef.current = next;
      setPhase(next);
    };

    const paint = (travel: number, progress: number, animate: boolean) => {
      const transition = animate && !prefersReducedMotion() ? 'transform 200ms ease-out, opacity 200ms ease-out' : 'none';
      holder.style.transition = transition;
      holder.style.transform = `translate3d(0, ${travel - 48}px, 0) scale(${0.8 + 0.2 * progress})`;
      holder.style.opacity = String(Math.min(1, progress * 1.4));
      ring.style.transform = `rotate(${Math.round(progress * 300)}deg)`;
    };

    const schedulePaint = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const progress = Math.min(1, pull / THRESHOLD);
        paint(Math.min(pull * 0.5, MAX_TRAVEL), progress, false);
      });
    };

    const reset = () => {
      tracking = false;
      pulling = false;
      pull = 0;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      paint(0, 0, true);
      if (phaseRef.current !== 'refreshing') setPhaseBoth('idle');
    };

    const onStart = (event: TouchEvent) => {
      tracking = false;
      pulling = false;
      pull = 0;
      if (phaseRef.current === 'refreshing') return;
      if (event.touches.length !== 1 || window.scrollY > 0) return;
      if (root.style.overflowY === 'hidden') return;
      if (event.target instanceof Element && event.target.closest('[data-no-pull], input, textarea, select, [contenteditable="true"]')) return;
      tracking = true;
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
    };

    const onMove = (event: TouchEvent) => {
      if (!tracking) return;
      if (event.touches.length > 1 || window.scrollY > 0) {
        reset();
        return;
      }
      const dy = event.touches[0].clientY - startY;
      const dx = event.touches[0].clientX - startX;
      if (!pulling) {
        if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
        if (dy <= 0 || Math.abs(dy) < Math.abs(dx) * 1.5) {
          tracking = false;
          return;
        }
        pulling = true;
      }
      pull = Math.max(0, dy);
      const ready = pull >= THRESHOLD;
      if (ready && phaseRef.current !== 'ready') haptic(8);
      setPhaseBoth(ready ? 'ready' : 'pull');
      schedulePaint();
    };

    const onEnd = () => {
      if (!tracking) return;
      const fire = pulling && pull >= THRESHOLD;
      tracking = false;
      pulling = false;
      pull = 0;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (!fire) {
        reset();
        return;
      }
      setPhaseBoth('refreshing');
      paint(40, 1, true);
      requestRefresh();
      timer = window.setTimeout(() => {
        phaseRef.current = 'idle';
        setPhase('idle');
        paint(0, 0, true);
      }, HOLD_MS);
    };

    document.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('touchmove', onMove, { passive: true });
    document.addEventListener('touchend', onEnd, { passive: true });
    document.addEventListener('touchcancel', reset, { passive: true });
    return () => {
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
      document.removeEventListener('touchcancel', reset);
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      delete root.dataset.ptr;
    };
  }, [enabled]);

  if (!enabled) return null;

  const label = phase === 'ready' ? 'Release to refresh' : phase === 'refreshing' ? 'Refreshing' : 'Pull to refresh';

  return (
    <>
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-x-0 top-[calc(var(--nav-offset,0px)+0.5rem)] z-30 flex justify-center sm:hidden"
      >
        <div ref={holderRef} className="flex flex-col items-center gap-1" style={{ opacity: 0, transform: 'translate3d(0, -48px, 0)' }}>
          <div className="ssf-glass relative flex h-10 w-10 items-center justify-center rounded-full border border-ssf-border shadow-sm">
            <div
              ref={ringRef}
              className={`absolute inset-0 rounded-full border-2 border-ssf-green/20 border-t-ssf-green ${
                phase === 'refreshing' ? 'animate-spin motion-reduce:animate-none' : ''
              }`}
            />
            <ArrowDown
              className={`h-4 w-4 text-ssf-green transition-transform duration-200 motion-reduce:transition-none ${
                phase === 'ready' || phase === 'refreshing' ? 'rotate-180' : ''
              }`}
            />
          </div>
          <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ssf-ink">{label}</span>
        </div>
      </div>
      <p role="status" className="sr-only">
        {phase === 'refreshing' ? 'Refreshing' : ''}
      </p>
    </>
  );
}
