import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useGlassGlow } from '../hooks/useGlassGlow';

/**
 * Phone-only action bar pinned in the thumb zone, directly above the unit tab bar.
 * It only hosts controls; the caller owns the handlers. Publishes html[data-actionbar] so BackToTop
 * and the page bottom padding clear it. Rendered in a portal so no ancestor transform can move it.
 */
export function StickyActionBar({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useGlassGlow(ref);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.actionbar = '1';
    // The bar grows with status or error lines, so publish its real height (CSS keeps 68px as the first-paint value).
    const el = ref.current;
    const publish = () => {
      if (el) root.style.setProperty('--actionbar-offset', `${Math.ceil(el.getBoundingClientRect().height)}px`);
    };
    publish();
    const ro = el ? new ResizeObserver(publish) : null;
    if (el) ro?.observe(el);
    return () => {
      ro?.disconnect();
      root.style.removeProperty('--actionbar-offset');
      delete root.dataset.actionbar;
    };
  }, []);

  return createPortal(
    <div
      ref={ref}
      role="region"
      aria-label={label}
      className="ssf-glass no-print fixed inset-x-0 bottom-[var(--tabbar-offset,0px)] z-[39] border-t border-ssf-border px-4 py-2.5 sm:hidden"
    >
      <div className="mx-auto flex max-w-lg flex-col gap-1.5">{children}</div>
    </div>,
    document.body,
  );
}
