import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface ConfirmOptions {
  title: string;
  /** What will happen, including what is affected and whether it can be undone. */
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** 'danger' gives the Confirm button red styling. */
  variant?: 'danger' | 'default';
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

interface Pending extends ConfirmOptions {
  resolve: (value: boolean) => void;
  /** Unit accent vars copied from the nearest .unit-themed ancestor of the focused element, or the page's themed root, at open time. */
  accentStyle?: CSSProperties;
}

const ACCENT_VARS = [
  '--color-unit-accent',
  '--color-unit-accent-dark',
  '--color-unit-accent-tint',
  '--color-unit-accent-border',
];

function readThemeAccent(): CSSProperties | undefined {
  const active = document.activeElement;
  const fromFocus = active instanceof Element ? active.closest<HTMLElement>('.unit-themed') : null;
  // Focus is often on the navbar or body, so fall back to the themed page root.
  const themed = fromFocus ?? document.querySelector<HTMLElement>('.unit-themed');
  if (!themed) return undefined;
  const computed = getComputedStyle(themed);
  const style: Record<string, string> = {};
  for (const name of ACCENT_VARS) {
    const value = computed.getPropertyValue(name).trim();
    if (value) style[name] = value;
  }
  return Object.keys(style).length ? (style as CSSProperties) : undefined;
}

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const pendingRef = useRef<Pending | null>(null);
  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  const confirm = useCallback<ConfirmFn>((options) => {
    return new Promise<boolean>((resolve) => {
      // If one is already open, cancel it first.
      pendingRef.current?.resolve(false);
      setPending({ ...options, resolve, accentStyle: readThemeAccent() });
    });
  }, []);

  const close = useCallback((result: boolean) => {
    setPending((current) => {
      current?.resolve(result);
      return null;
    });
  }, []);

  const value = useMemo(() => confirm, [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {pending ? <ConfirmCard options={pending} onClose={close} /> : null}
    </ConfirmContext.Provider>
  );
}

function ConfirmCard({ options, onClose }: { options: Pending; onClose: (result: boolean) => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();
  const danger = options.variant !== 'default';

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    // The html element already reserves the scrollbar gutter, so hiding overflow does not shift layout.
    const html = document.documentElement;
    const previousOverflow = html.style.overflowY;
    html.style.overflowY = 'hidden';
    cancelRef.current?.focus();

    return () => {
      html.style.overflowY = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose(false);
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
      className={`${options.accentStyle ? 'unit-themed ' : ''}fixed inset-0 z-50 flex items-center justify-center bg-ssf-ink/50 p-4`}
      style={options.accentStyle}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose(false);
      }}
    >
      <div
        ref={cardRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="w-full max-w-md rounded-2xl border border-ssf-border bg-white p-5 shadow-[0_24px_48px_-12px_rgba(17,24,39,0.35)] sm:p-6"
      >
        <h2 id={titleId} className="text-lg font-bold text-ssf-ink">
          {options.title}
        </h2>
        <div id={descId} className="mt-2 text-sm leading-relaxed text-ssf-muted">
          {options.message}
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={() => onClose(false)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-ssf-line-strong bg-white px-5 py-2.5 text-sm font-semibold text-ssf-ink transition hover:bg-ssf-subtle active:scale-[0.98]"
          >
            {options.cancelLabel ?? 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => onClose(true)}
            className={`inline-flex min-h-[44px] items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-white transition active:scale-[0.98] ${
              danger ? 'bg-ssf-danger hover:bg-red-800' : 'bg-ssf-green hover:bg-ssf-green-dark'
            }`}
          >
            {options.confirmLabel ?? 'Confirm'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside ConfirmProvider');
  return ctx;
}
