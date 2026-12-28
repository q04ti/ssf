import type { MouseEvent } from 'react';
import { prefersReducedMotion } from './motion';
import { hasCachedUnit } from '../hooks/useUnit';

/** Name shared by the HomePage card title and the unit page h1. Only one element holds it at a time. */
export const UNIT_TITLE_TRANSITION = 'unit-title';

/**
 * Click handler for a Link. For a plain left click in a browser with View Transitions it
 * morphs the clicked card title into the unit page header. Anything else (modifier keys,
 * middle click, target, reduced motion, no support) is left to the Link's normal navigation.
 */
export function handleUnitLinkClick(
  e: MouseEvent<HTMLAnchorElement>,
  to: string,
  slug: string,
  navigate: (to: string) => void,
) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const target = e.currentTarget.getAttribute('target');
  if (target && target !== '_self') return;
  // Older browsers lack the API even though the DOM typings declare it.
  const doc: Partial<Pick<Document, 'startViewTransition'>> = document;
  const start = doc.startViewTransition?.bind(document);
  // Without a cached unit the page renders a skeleton with no title to morph into, so navigate normally.
  if (!start || prefersReducedMotion() || !hasCachedUnit(slug)) return;

  e.preventDefault();
  const title = e.currentTarget.querySelector<HTMLElement>('[data-vt-title]');
  if (title) title.style.setProperty('view-transition-name', UNIT_TITLE_TRANSITION);
  const clear = () => title?.style.removeProperty('view-transition-name');
  try {
    const transition = start(() => {
      navigate(to);
      // React Router commits navigation in a transition, so wait until the new header is in the DOM
      // before the browser captures the new snapshot (capped so a slow render never stalls the page).
      return new Promise<void>((resolve) => {
        const t0 = performance.now();
        const check = () => {
          const arrived = document.querySelector('[data-unit-title]');
          if (arrived || performance.now() - t0 > 600) resolve();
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
