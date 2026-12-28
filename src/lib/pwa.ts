import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

type State = { needRefresh: boolean; offlineReady: boolean };

let state: State = { needRefresh: false, offlineReady: false };
const listeners = new Set<() => void>();
let updateSW: ((reload?: boolean) => Promise<void>) | undefined;

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

/** Registers the service worker after the window load event so it never competes with first paint. */
export function registerPwa() {
  if (!('serviceWorker' in navigator)) return;
  const start = () => {
    updateSW = registerSW({
      onNeedRefresh: () => set({ needRefresh: true }),
      onOfflineReady: () => set({ offlineReady: true }),
    });
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

/** Activates the waiting worker (SKIP_WAITING) and reloads the page. */
export function applyUpdate() {
  return updateSW?.(true);
}

export function dismissPwa() {
  set({ needRefresh: false, offlineReady: false });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function usePwaState(): State {
  return useSyncExternalStore(subscribe, () => state);
}
