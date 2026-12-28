import type { MouseEvent } from 'react';
import { hasCachedUnit } from '../hooks/useUnit';
import { flushSync } from 'react-dom';
import { isLowEnd, prefersReducedMotion } from './motion';
import { prefetchUnitRoutes } from './prefetch';
import { markUnitClick } from './perfMarks';

/** Name shared by the HomePage card title and the unit page h1. Only one element holds it at a time. */
export const UNIT_TITLE_TRANSITION = 'unit-title';

/** True on a device where the shared-title morph is cheap enough and expected: fine pointer, wide screen, not low end. */
function canMorph(): boolean {
  if (typeof matchMedia !== 'function') return false;
  if (prefersReducedMotion() || isLowEnd()) return false;
  if (matchMedia('(pointer: coarse)').matches || matchMedia('(hover: none)').matches) return false;
  return window.innerWidth >= 768;
}

/**
 * Click handler for a Link. On desktop (fine pointer, 768px or wider, not low end, motion allowed) it morphs the
 * clicked card title into the unit page header. Everywhere else, and for modifier keys, middle click, target or
 * browsers without View Transitions, it does nothing and the Link navigates at once. Touch and narrow screens never
 * call startViewTransition, because snapshotting the old page freezes it before the tap shows any result.
 */
export function handleUnitLinkClick(
  e: MouseEvent<HTMLAnchorElement>,
  to: string,
  navigate: (to: string) => void,
) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const target = e.currentTarget.getAttribute('target');
  if (target && target !== '_self') return;
  const slug = to.split('/')[2]?.split(/[?#]/)[0];
  markUnitClick(slug);
  if (slug) prefetchUnitRoutes(slug);
  // Nothing to morph into yet: do not freeze the old page waiting for the new header.
  if (!slug || !hasCachedUnit(slug) || !canMorph()) return;
  // Older browsers lack the API even though the DOM typings declare it.
  const doc: Partial<Pick<Document, 'startViewTransition'>> = document;
  const start = doc.startViewTransition?.bind(document);
  if (!start) return;

  e.preventDefault();
  const title = e.currentTarget.querySelector<HTMLElement>('[data-vt-title]');
  if (title) title.style.setProperty('view-transition-name', UNIT_TITLE_TRANSITION);
  const clear = () => title?.style.removeProperty('view-transition-name');
  try {
    const transition = start(() => {
      // Commit the route synchronously, so the new header is in the DOM when the browser captures the new
      // snapshot. No polling and no hold.
      flushSync(() => navigate(to));
    });
    transition.finished.then(clear, clear);
  } catch {
    clear();
    navigate(to);
  }
}
