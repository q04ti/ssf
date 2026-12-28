import { useEffect } from 'react';
import type { RefObject } from 'react';
import { useNavigate } from 'react-router-dom';

const EDGE_GUARD = 24;
const MIN_DISTANCE = 60;
const MAX_DURATION = 800;
const PHONE_QUERY = '(max-width: 639px)';

/** True when the touch began somewhere a horizontal drag has its own meaning. */
function startsInHorizontalControl(start: EventTarget | null, boundary: HTMLElement): boolean {
  let node = start instanceof HTMLElement ? start : null;
  while (node && node !== boundary.parentElement) {
    if (node.matches('[data-no-swipe], input, textarea, select, [contenteditable="true"], [role="slider"]')) {
      return true;
    }
    const overflowX = getComputedStyle(node).overflowX;
    if ((overflowX === 'auto' || overflowX === 'scroll') && node.scrollWidth > node.clientWidth + 1) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * Swipe left or right inside `ref` to move between sibling tab routes. Phones only.
 * Passive listeners, never calls preventDefault, so vertical scrolling and the browser back-swipe are untouched.
 * `index` is the current tab (-1 disables the gesture).
 */
export function useSwipeTabs(ref: RefObject<HTMLElement | null>, paths: string[], index: number): void {
  const navigate = useNavigate();
  const pathsKey = paths.join('|');

  useEffect(() => {
    const el = ref.current;
    if (!el || index < 0) return;
    const tabs = pathsKey.split('|');
    let start: { x: number; y: number; at: number } | null = null;

    const onStart = (event: TouchEvent) => {
      start = null;
      if (event.touches.length !== 1 || !window.matchMedia(PHONE_QUERY).matches) return;
      if (document.documentElement.style.overflowY === 'hidden') return;
      const touch = event.touches[0];
      if (touch.clientX < EDGE_GUARD || touch.clientX > window.innerWidth - EDGE_GUARD) return;
      if (startsInHorizontalControl(event.target, el)) return;
      start = { x: touch.clientX, y: touch.clientY, at: Date.now() };
    };
    const onMove = (event: TouchEvent) => {
      if (event.touches.length > 1) start = null;
    };
    const onEnd = (event: TouchEvent) => {
      const begin = start;
      start = null;
      if (!begin) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - begin.x;
      const dy = touch.clientY - begin.y;
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) <= Math.abs(dy) * 2) return;
      if (Date.now() - begin.at > MAX_DURATION) return;
      if (window.getSelection()?.toString()) return;
      const target = tabs[index + (dx < 0 ? 1 : -1)];
      if (target) navigate(target);
    };
    const onCancel = () => {
      start = null;
    };

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: true });
    el.addEventListener('touchend', onEnd, { passive: true });
    el.addEventListener('touchcancel', onCancel, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onCancel);
    };
  }, [ref, pathsKey, index, navigate]);
}
