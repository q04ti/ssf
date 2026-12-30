import { t } from '../lib/i18n';
import { Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { dismissInstall, promptInstall, useInstall, usePwaState } from '../lib/pwa';
import { ui } from '../lib/ui';

/** Shared placement: above the floating dock and BackToTop on phones, bottom left on larger screens. */
export const pwaToastPlacement =
  'no-print fixed z-30 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+3rem)] max-sm:[html[data-tabbar]_&]:bottom-[calc(var(--tabbar-offset,0px)+3rem)] sm:bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-[max(0.75rem,env(safe-area-inset-left))] right-[max(0.75rem,env(safe-area-inset-right))] sm:right-auto sm:w-[22rem]';

/**
 * Dismissible install card. Shown from the second visit, or once the user opens a unit, never on first paint,
 * never in standalone, and never while an update toast is showing.
 */
export function InstallCard() {
  const { cardEligible, visits, isIOS, iosNeedsSafari } = useInstall();
  const { needRefresh } = usePwaState();
  const { pathname } = useLocation();
  const [openedUnit, setOpenedUnit] = useState(false);
  const [ready, setReady] = useState(false);

  if (!openedUnit && pathname.startsWith('/u/')) setOpenedUnit(true);

  // Never on first paint: wait for the browser to be idle after mount.
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 3000);
    return () => window.clearTimeout(t);
  }, []);

  const eligible = cardEligible && (visits >= 2 || openedUnit);
  if (!ready || !eligible || needRefresh) return null;

  return (
    <div role="region" aria-label={t('Install app')} className={pwaToastPlacement}>
      <div className="flex items-start gap-3 rounded-2xl border border-ssf-border bg-white p-3 pr-2 shadow-[0_12px_32px_-12px_rgba(17,24,39,0.28)]">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ssf-green-tint text-ssf-green">
          <Download className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ssf-ink">Install SSF</p>
          <p className="text-xs text-ssf-muted">
            {iosNeedsSafari
              ? 'Open in Safari to install SSF on your Home Screen.'
              : 'Add SSF to your home screen for quick access, even on a weak connection.'}
          </p>
          {!iosNeedsSafari && (
            <button type="button" onClick={() => void promptInstall()} className={`${ui.btnPrimary} mt-2 !min-h-[40px] !px-4 !py-1.5 !text-sm`}>
              {isIOS ? 'Show me how' : 'Install'}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={dismissInstall}
          aria-label="Dismiss install suggestion"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ssf-muted transition-colors hover:bg-ssf-subtle hover:text-ssf-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ssf-green"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
