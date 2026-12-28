import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useGlassGlow } from '../hooks/useGlassGlow';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
const DISMISS_DISTANCE = 96;

/**
 * Modal sheet anchored to the bottom of the screen. Drag the handle down to dismiss.
 * Traps focus, closes on Escape and backdrop press, restores focus on close, and locks page scroll
 * without layout shift (the html element already reserves the scrollbar gutter).
 * Sits at z-50, below the grain overlay (z-60).
 */
export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startY: number; pointerId: number } | null>(null);
  const [dragY, setDragY] = useState(0);
  const titleId = useId();
  useGlassGlow(sheetRef, open);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const previousOverflow = html.style.overflowY;
    html.style.overflowY = 'hidden';
    const first = sheetRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? sheetRef.current)?.focus();
    return () => {
      html.style.overflowY = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      const sheet = sheetRef.current;
      if (event.key !== 'Tab' || !sheet) return;
      const nodes = Array.from(sheet.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) {
        event.preventDefault();
        sheet.focus();
        return;
      }
      const firstNode = nodes[0];
      const lastNode = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === firstNode || active === sheet || !sheet.contains(active))) {
        event.preventDefault();
        lastNode.focus();
      } else if (!event.shiftKey && (active === lastNode || !sheet.contains(active))) {
        event.preventDefault();
        firstNode.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const onDragStart = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = { startY: event.clientY, pointerId: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }, []);

  const onDragMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setDragY(Math.max(0, event.clientY - drag.startY));
  }, []);

  const onDragEnd = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      const distance = Math.max(0, event.clientY - drag.startY);
      setDragY(0);
      if (distance > DISMISS_DISTANCE) onClose();
    },
    [onClose],
  );

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden="true"
        className="ssf-sheet-backdrop absolute inset-0 bg-ssf-ink/50"
        onMouseDown={onClose}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="ssf-sheet ssf-glass absolute inset-x-0 bottom-0 mx-auto flex max-h-[85dvh] w-full max-w-lg flex-col rounded-t-3xl border border-b-0 border-ssf-border bg-white [--glass-shadow:0_-16px_40px_-12px_rgba(17,24,39,0.3)] outline-none"
        style={{ transform: dragY ? `translateY(${dragY}px)` : undefined, transition: dragY ? 'none' : undefined }}
      >
        <div
          className="flex min-h-[44px] shrink-0 cursor-grab items-center justify-center touch-none"
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          <span aria-hidden="true" className="h-1.5 w-10 rounded-full bg-ssf-line-strong" />
        </div>
        <h2 id={titleId} className="px-5 text-lg font-bold text-ssf-ink">
          {title}
        </h2>
        <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
