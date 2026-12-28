import { useEffect } from 'react';
import type { RefObject } from 'react';
import { canRunHeavyMotion } from '../lib/motion';

/**
 * Feeds the .ssf-glass glow: while a finger or pointer is down on the element, --gx and --gy follow it
 * and data-glow="on" reveals the soft highlight. Only CSS variables change, no layout or transforms.
 */
export function useGlassGlow(ref: RefObject<HTMLElement | null>, active = true): void {
  useEffect(() => {
    const el = ref.current;
    if (!active || !el || !canRunHeavyMotion()) return;
    let raf = 0;
    let pending: { x: number; y: number } | null = null;
    const flush = () => {
      raf = 0;
      if (!pending) return;
      el.style.setProperty('--gx', `${pending.x}px`);
      el.style.setProperty('--gy', `${pending.y}px`);
    };
    const track = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      pending = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      if (!raf) raf = requestAnimationFrame(flush);
    };
    const down = (event: PointerEvent) => {
      track(event);
      el.dataset.glow = 'on';
    };
    const up = () => {
      delete el.dataset.glow;
    };
    el.addEventListener('pointerdown', down, { passive: true });
    el.addEventListener('pointermove', track, { passive: true });
    el.addEventListener('pointerup', up, { passive: true });
    el.addEventListener('pointercancel', up, { passive: true });
    el.addEventListener('pointerleave', up, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', track);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('pointerleave', up);
      delete el.dataset.glow;
    };
  }, [ref, active]);
}
