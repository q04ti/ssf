import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { SiteLogo } from './SiteLogo';
import { ui } from '../lib/ui';

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function WelcomeDialog({ onClose, onFindUnit }: { onClose: () => void; onFindUnit: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const previousOverflow = html.style.overflowY;
    html.style.overflowY = 'hidden';
    primaryRef.current?.focus();
    return () => {
      html.style.overflowY = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !cardRef.current) return;
      const nodes = Array.from(cardRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !cardRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !cardRef.current.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return createPortal(
    <div
      className="ssf-welcome-backdrop fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-ssf-ink/50 p-4 sm:items-center"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="ssf-welcome-card relative w-full max-w-md rounded-2xl border border-ssf-border bg-white p-5 shadow-[0_24px_48px_-12px_rgba(17,24,39,0.35)] sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close welcome message"
          className="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-ssf-muted transition hover:bg-ssf-subtle hover:text-ssf-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="border-l-4 border-ssf-green pl-3">
          <SiteLogo size="sm" className="!h-9" />
        </div>
        <h2 id={titleId} className="mt-4 pr-8 text-xl font-bold text-ssf-ink">
          Welcome to SSF Unit Hub
        </h2>
        <p id={descId} className="mt-2 text-[15px] leading-relaxed text-ssf-muted">
          This is where SSF units post their programs, circulars and updates — all in one place. Find your unit, join programs, earn points for participating, and redeem them for rewards. Committee members manage everything for their unit from here.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse sm:justify-start">
          <button ref={primaryRef} type="button" onClick={onFindUnit} className={ui.btnPrimary}>
            Find my unit
          </button>
          <button type="button" onClick={onClose} className={ui.btnSecondary}>
            Explore
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
