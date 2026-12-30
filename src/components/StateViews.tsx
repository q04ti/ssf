import { t } from '../lib/i18n';
import { WifiOff } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ui } from '../lib/ui';
import { ErrorIllustration } from './Illustrations';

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
        You're offline. Showing saved data.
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
      className="rounded-2xl border border-ssf-danger-border bg-ssf-danger-bg p-5 text-sm text-ssf-danger"
    >
      <p className="font-semibold">{t('Something went wrong')}</p>
      <p className="mt-1 text-xs leading-relaxed text-ssf-muted">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={`${ui.btnSecondary} mt-3 text-xs`}>
          {t('Try again')}
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  compact = false,
  illustration,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  compact?: boolean;
  /** Line-art illustration from Illustrations.tsx.  */
  illustration?: ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl border border-ssf-border bg-white px-6 text-center ${compact ? 'py-8' : 'py-14'}`}
    >
      {illustration && (
        <div className={`mx-auto mb-4 flex justify-center [&>svg]:h-auto ${compact ? '[&>svg]:w-24' : '[&>svg]:w-40'}`}>
          {illustration}
        </div>
      )}
      <p className={`font-bold text-ssf-ink ${compact ? 'text-base' : 'text-lg'}`}>{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ssf-muted">{description}</p>
      {action && <div className={compact ? 'mt-3' : 'mt-5'}>{action}</div>}
    </div>
  );
}

export function UnitLoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-12">
      <ErrorIllustration className="mx-auto mb-4 h-auto w-40" />
      <ErrorNotice message={message} onRetry={onRetry} />
      <Link to="/" className="mt-4 inline-flex min-h-[44px] items-center sm:min-h-0 text-sm font-semibold text-ssf-green hover:underline">
        Back to all units
      </Link>
    </main>
  );
}
