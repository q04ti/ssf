import type { MouseEvent } from 'react';
import { hasCachedUnit } from '../hooks/useUnit';
import { prefersReducedMotion } from './motion';
import { prefetchUnitRoutes } from './prefetch';
import { markUnitClick } from './perfMarks';

/** Name shared by the HomePage card title and the unit page h1. Only one element holds it at a time. */
export const UNIT_TITLE_TRANSITION = 'unit-title';

/** Longest the old page is held for the shared-title morph. Only used when the unit is already cached. */
const MAX_HOLD_MS = 80;

/**
 * Click handler for a Link. For a plain left click in a browser with View Transitions it
 * morphs the clicked card title into the unit page header. Anything else (modifier keys,
 * middle click, target, reduced motion, no support) is left to the Link's normal navigation.
 * A unit that is not cached navigates immediately with no hold, so the unit skeleton paints at once.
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
  if (!slug || !hasCachedUnit(slug)) return;
  // Older browsers lack the API even though the DOM typings declare it.
  const doc: Partial<Pick<Document, 'startViewTransition'>> = document;
  const start = doc.startViewTransition?.bind(document);
  if (!start || prefersReducedMotion()) return;

  e.preventDefault();
  const title = e.currentTarget.querySelector<HTMLElement>('[data-vt-title]');
  if (title) title.style.setProperty('view-transition-name', UNIT_TITLE_TRANSITION);
  const clear = () => title?.style.removeProperty('view-transition-name');
  try {
    const transition = start(() => {
      navigate(to);
      // React Router commits navigation in a transition, so wait briefly for the new header to be in the DOM
      // before the browser captures the new snapshot (hard cap, the unit is cached so it is normally there at once).
      return new Promise<void>((resolve) => {
        const t0 = performance.now();
        const check = () => {
          const arrived = document.querySelector('[data-unit-title]');
          if (arrived || performance.now() - t0 > MAX_HOLD_MS) resolve();
          else requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      });
    });
    transition.finished.then(clear, clear);
  } catch {
    clear();
    navigate(to);
  }
}
