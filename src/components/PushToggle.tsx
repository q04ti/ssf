import { t } from '../lib/i18n';
import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { disablePush, enablePush, getPushState } from '../lib/push';
import { haptic } from '../lib/motion';
import { ui } from '../lib/ui';

type State = 'loading' | 'on' | 'off' | 'denied' | 'unsupported';

/** Turn phone alerts on or off. Renders nothing where alerts cannot work (no key, old browser). */
export function PushToggle({ userId }: { userId: string }) {
  const [state, setState] = useState<State>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void getPushState().then((s) => {
      if (alive) setState(s);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (state === 'loading' || state === 'unsupported') return null;

  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      if (state === 'on') {
        await disablePush();
        setState('off');
      } else {
        setState(await enablePush(userId));
        haptic(12);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change alerts.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`${ui.panel} flex flex-wrap items-center justify-between gap-3 !py-3.5`}>
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
            state === 'on' ? 'bg-ssf-green text-white' : 'bg-ssf-green-tint text-ssf-green'
          }`}
        >
          {state === 'on' ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-ssf-ink">{t('Phone alerts')}</p>
          <p className="text-xs text-ssf-muted">
            {state === 'on'
              ? 'On. You will hear about new programs, circulars and programs starting soon.'
              : state === 'denied'
                ? 'Blocked in your browser settings. Allow notifications for this site to turn them on.'
                : 'Get a buzz for new programs, circulars and programs starting soon.'}
          </p>
        </div>
      </div>
      {state !== 'denied' && (
        <button type="button" onClick={() => void toggle()} disabled={busy} className={`${state === 'on' ? ui.btnSecondary : ui.btnPrimary} text-xs`}>
          {busy ? 'Please wait...' : state === 'on' ? 'Turn off' : 'Turn on'}
        </button>
      )}
      {error && (
        <p role="alert" className="w-full text-xs font-medium text-ssf-danger">
          {error}
        </p>
      )}
    </div>
  );
}
