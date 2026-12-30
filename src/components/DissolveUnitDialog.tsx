import { t } from '../lib/i18n';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ui } from '../lib/ui';

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** Second step of dissolving a unit: the final button unlocks only when the typed text equals the unit name exactly. */
export function DissolveUnitDialog({
  unitName,
  busy,
  error,
  onCancel,
  onConfirm,
}: {
  unitName: string;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [typed, setTyped] = useState('');
  const cardRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const inputId = useId();
  const matches = typed === unitName;
  const busyRef = useRef(busy);
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const previousOverflow = html.style.overflowY;
    html.style.overflowY = 'hidden';
    inputRef.current?.focus();
    return () => {
      html.style.overflowY = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!busyRef.current) onCancel();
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
  }, [onCancel]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ssf-ink/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <div
        ref={cardRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-2xl border border-ssf-border bg-white p-5 shadow-[0_24px_48px_-12px_rgba(17,24,39,0.35)] sm:p-6"
      >
        <h2 id={titleId} className="text-lg font-bold text-ssf-ink">
          Type the unit name to confirm
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ssf-muted">
          This cannot be undone. To dissolve this unit, type its exact name:{' '}
          <span className="font-semibold text-ssf-ink">{unitName}</span>
        </p>
        <label htmlFor={inputId} className="sr-only">
          Unit name
        </label>
        <input
          id={inputId}
          ref={inputRef}
          type="text"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          disabled={busy}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className={`mt-4 w-full ${ui.input}`}
        />
        {error ? (
          <p role="alert" className="mt-3 text-sm font-medium text-ssf-danger">
            {error}
          </p>
        ) : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-ssf-line-strong bg-white px-5 py-2.5 text-sm font-semibold text-ssf-ink transition hover:bg-ssf-subtle active:scale-[0.98] disabled:opacity-60"
          >
            {t('Cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!matches || busy}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-ssf-danger px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? 'Dissolving...' : 'Dissolve unit'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
