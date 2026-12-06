import { WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ui } from '../lib/ui';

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
      className="no-print border-b border-[#E5C9C5] bg-[#FDF7F7] px-4 py-2 text-center text-xs font-medium text-[#992B2B]"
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
      className="rounded-[12px] border border-[#E5C9C5] bg-white p-5 text-sm text-[#992B2B]"
    >
      <p className="font-semibold">Something went wrong</p>
      <p className="mt-1 text-xs leading-relaxed text-[#4E5D53]">{message}</p>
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
    <div className="rounded-[12px] border border-[#DCE3DD] bg-white p-8 text-center">
      <p className="text-sm font-bold text-[#111A14]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#4E5D53]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10" aria-busy="true" aria-label="Loading content">
      <div className="h-8 w-56 rounded-lg bg-[#EDF1EE]" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-20 rounded-[12px] border border-[#E7ECE8] bg-[#F7F9F7]" />
        ))}
      </div>
    </div>
  );
}
