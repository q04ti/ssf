import { RefreshCw, X } from 'lucide-react';
import { applyUpdate, dismissPwa, usePwaState } from '../lib/pwa';
import { ui } from '../lib/ui';
import { pwaToastPlacement } from './InstallCard';

/** Shown when a new service worker is waiting. The page only reloads after the user presses Refresh. */
export function UpdateToast() {
  const { needRefresh } = usePwaState();
  if (!needRefresh) return null;
  return (
    <div role="status" aria-live="polite" className={pwaToastPlacement}>
      <div className="flex items-center gap-3 rounded-2xl border border-ssf-border bg-white p-3 pr-2 shadow-[0_12px_32px_-12px_rgba(17,24,39,0.28)]">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ssf-green-tint text-ssf-green">
          <RefreshCw className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1 text-sm font-semibold text-ssf-ink">New version available.</p>
        <button type="button" onClick={() => void applyUpdate()} className={`${ui.btnPrimary} !min-h-[40px] !px-4 !py-1.5 !text-sm`}>
          Refresh
        </button>
        <button
          type="button"
          onClick={dismissPwa}
          aria-label="Dismiss update notice"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ssf-muted transition-colors hover:bg-ssf-subtle hover:text-ssf-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
