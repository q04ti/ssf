import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import type { ElementType, ReactNode } from 'react';

interface CollapsibleRowProps {
  /** Type label shown small and uppercase, e.g. "Circular". */
  label: string;
  icon?: ElementType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>;
  title: string;
  /** Short date text, e.g. "7 Dec". */
  date?: string;
  /** Optional pill next to the date (e.g. Today). */
  datePill?: ReactNode;
  /** Optional second line (time, venue). Wraps to at most 2 lines while collapsed. */
  meta?: string;
  /** Right-aligned value shown in the header (e.g. points). */
  trailing?: ReactNode;
  /** Full content shown on expand. */
  children: ReactNode;
  accentClassName?: string;
}

/**
 * Compact expandable row. Collapsed it shows type, title, short date and meta;
 * tapping the header button reveals the full content in place. Each row keeps its own
 * state, so several rows can be open at once.
 */
export function CollapsibleRow({
  label,
  icon: Icon,
  title,
  date,
  datePill,
  meta,
  trailing,
  children,
  accentClassName = 'border-ssf-green',
}: CollapsibleRowProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className={`rounded-xl border border-l-2 border-ssf-border bg-white ${accentClassName}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[44px] w-full items-start gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-ssf-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green motion-reduce:transition-none"
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold uppercase tracking-wider text-ssf-green">
            <span className="inline-flex items-center gap-1.5">
              {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
              {label}
            </span>
            {date && (
              <span className="font-medium normal-case tracking-normal text-ssf-muted">{date}</span>
            )}
            {datePill}
          </span>
          <span className="mt-0.5 block break-words text-[15px] font-bold leading-snug text-ssf-ink">
            {title}
          </span>
          {meta && (
            <span className="mt-0.5 block line-clamp-2 break-words text-xs text-ssf-muted">{meta}</span>
          )}
        </span>
        {trailing && <span className="shrink-0 self-center">{trailing}</span>}
        <ChevronDown
          className={`mt-1 h-4 w-4 shrink-0 self-start text-ssf-muted transition-transform duration-200 motion-reduce:transition-none ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      <div
        id={panelId}
        role="region"
        aria-label={title}
        aria-hidden={!open}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-ssf-border px-3.5 pb-3 pt-2.5">{children}</div>
        </div>
      </div>
    </div>
  );
}
