import { t } from '../lib/i18n';
import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { ui } from '../lib/ui';
import { ErrorIllustration, OfflineIllustration } from './Illustrations';

const RELOAD_FLAG = 'ssf-chunk-reload';

/** True for a failed dynamic import: a stale hashed chunk after a deploy, or a dropped connection. */
function isChunkError(error: unknown): boolean {
  const text = `${error instanceof Error ? error.name : ''} ${error instanceof Error ? error.message : String(error)}`;
  return /ChunkLoadError|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed/i.test(
    text,
  );
}

interface Props {
  children: ReactNode;
  /** Clears a shown error when this value changes (pass the current path). */
  resetKey?: string;
}

interface State {
  error: Error | null;
}

/**
 * Catches render and lazy-chunk failures under the routes. A chunk failure triggers one automatic
 * reload per tab session (guarded by sessionStorage) to pick up the new build; after that, or for any
 * other error, it shows a small retry card.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isChunkError(error)) {
      try {
        if (sessionStorage.getItem(RELOAD_FLAG) !== '1') {
          sessionStorage.setItem(RELOAD_FLAG, '1');
          window.location.reload();
          return;
        }
      } catch {
        // Storage blocked: fall through to the retry card instead of risking a reload loop.
      }
    }
    console.error('Route failed to render', error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const chunk = isChunkError(error);
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        {chunk ? (
          <OfflineIllustration className="mx-auto mb-4 h-auto w-40" />
        ) : (
          <ErrorIllustration className="mx-auto mb-4 h-auto w-40" />
        )}
        <div role="alert" className="rounded-2xl border border-ssf-danger-border bg-ssf-danger-bg p-5 text-sm text-ssf-danger">
          <p className="font-semibold">{chunk ? 'This page could not be loaded' : 'Something went wrong'}</p>
          <p className="mt-1 text-xs leading-relaxed text-ssf-muted">
            {chunk
              ? 'The app may have been updated, or your connection dropped. Reload to try again.'
              : 'An unexpected error stopped this page. You can try again or reload.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {!chunk && (
              <button type="button" onClick={() => this.setState({ error: null })} className={`${ui.btnSecondary} text-xs`}>
                {t('Try again')}
              </button>
            )}
            <button type="button" onClick={() => window.location.reload()} className={`${ui.btnSecondary} text-xs`}>
              Reload
            </button>
          </div>
        </div>
      </div>
    );
  }
}
