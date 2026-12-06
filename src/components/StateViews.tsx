import { WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ui } from '../lib/ui';
import { ArchStack, MosaicDissolve, Orb, Sparkle } from './Motifs';

export function OfflineBanner() {
  const [offline, setOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print border-b border-ssf-danger-border bg-ssf-danger-bg px-4 py-2 text-center text-xs font-medium text-ssf-danger"
    >
      <span className="inline-flex items-center gap-1.5">
        <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
        You appear to be offline. Data will refresh automatically once your connection returns.
      </span>
    </div>
  );
}

export function ErrorNotice({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-[24px] border border-ssf-danger-border bg-ssf-danger-bg p-5 text-sm text-ssf-danger"
    >
      <p className="font-semibold">Something went wrong</p>
      <p className="mt-1 text-xs leading-relaxed text-ssf-muted">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={`${ui.btnSecondary} mt-3 text-xs`}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-[24px] bg-[#FBEBD8] px-6 py-12 text-center">
      <Orb tone="peach" className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 opacity-70" />
      <Orb tone="green" className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 opacity-60" />
      <MosaicDissolve className="pointer-events-none absolute right-0 top-0 hidden h-16 w-28 opacity-80 sm:block" />
      <div className="relative mx-auto mb-4 h-16 w-28" aria-hidden="true">
        <ArchStack className="h-full w-full" />
        <Sparkle className="absolute -right-3 -top-2 h-5 w-5" />
      </div>
      <div className="relative">
      <p className="font-display text-lg font-bold text-ssf-ink">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ssf-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}

export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10" aria-busy="true" aria-label="Loading content">
      <div className="h-8 w-56 rounded-lg bg-ssf-skeleton" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-20 rounded-[24px] bg-ssf-skeleton/60" />
        ))}
      </div>
    </div>
  );
}
