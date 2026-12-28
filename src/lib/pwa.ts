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

/** Activates the waiting worker (SKIP_WAITING) and reloads the page. Only ever called from the user's click. */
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

/* ---------- Install (A2HS) ---------- */

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const DISMISS_KEY = 'ssf-install-dismissed';
const VISITS_KEY = 'ssf-visits';
const VISIT_SESSION_KEY = 'ssf-visit-counted';
const COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;

export type InstallSnapshot = {
  /** An install route exists right now: native prompt available, or iOS Safari instructions. Never true in standalone. */
  canInstall: boolean;
  /** iPhone or iPad Safari: no install prompt exists, so the Add to Home Screen instructions are shown. */
  isIOS: boolean;
  /** iOS in Chrome, Firefox or another in-app browser: Add to Home Screen is only offered by Safari. */
  iosNeedsSafari: boolean;
  installed: boolean;
  /** An install route or Safari hint exists and the card was not dismissed within the cooldown. */
  cardEligible: boolean;
  /** Number of separate sessions the user has visited. */
  visits: number;
  iosSheetOpen: boolean;
};

let deferredPrompt: InstallPromptEvent | null = null;
let installed = false;
let iosSheetOpen = false;
let installSnap: InstallSnapshot | null = null;
const installListeners = new Set<() => void>();

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode): the card just reappears next visit */
  }
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

function detectIOS(): { isIOS: boolean; iosNeedsSafari: boolean } {
  if (typeof navigator === 'undefined') return { isIOS: false, iosNeedsSafari: false };
  const ua = navigator.userAgent;
  // iPadOS 13+ reports a desktop Macintosh user agent; touch points tell it apart from a real Mac.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!ios) return { isIOS: false, iosNeedsSafari: false };
  const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo|GSA\/|FBAN|FBAV|Instagram|Line\//.test(ua);
  return { isIOS: !otherBrowser, iosNeedsSafari: otherBrowser };
}

function countVisit(): number {
  let visits = Number(readStorage(VISITS_KEY)) || 0;
  try {
    if (!sessionStorage.getItem(VISIT_SESSION_KEY)) {
      sessionStorage.setItem(VISIT_SESSION_KEY, '1');
      visits += 1;
      writeStorage(VISITS_KEY, String(visits));
    }
  } catch {
    /* ignore */
  }
  return visits;
}

let visitCount = 0;

function inCooldown(): boolean {
  const at = Number(readStorage(DISMISS_KEY));
  return at > 0 && Date.now() - at < COOLDOWN_MS;
}

function emitInstall() {
  installSnap = null;
  installListeners.forEach((l) => l());
}

/** Starts listening for the install events and counts this visit. Call once at startup. */
export function initInstall() {
  if (typeof window === 'undefined') return;
  visitCount = countVisit();
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as InstallPromptEvent;
    emitInstall();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferredPrompt = null;
    iosSheetOpen = false;
    emitInstall();
  });
  window.matchMedia('(display-mode: standalone)').addEventListener('change', emitInstall);
}

function getInstallSnapshot(): InstallSnapshot {
  if (installSnap) return installSnap;
  const standalone = isStandalone();
  const { isIOS, iosNeedsSafari } = detectIOS();
  const hidden = standalone || installed;
  const canInstall = !hidden && (deferredPrompt !== null || isIOS);
  installSnap = {
    canInstall,
    isIOS: !hidden && isIOS,
    iosNeedsSafari: !hidden && iosNeedsSafari,
    installed: installed || standalone,
    cardEligible: !hidden && (canInstall || iosNeedsSafari) && !inCooldown(),
    visits: visitCount,
    iosSheetOpen: iosSheetOpen && !hidden,
  };
  return installSnap;
}

function subscribeInstall(l: () => void) {
  installListeners.add(l);
  return () => installListeners.delete(l);
}

/** Opens the native install prompt when there is one, otherwise the iOS Add to Home Screen instructions. */
export async function promptInstall() {
  if (deferredPrompt) {
    const evt = deferredPrompt;
    deferredPrompt = null;
    emitInstall();
    await evt.prompt();
    const choice = await evt.userChoice;
    if (choice.outcome === 'dismissed') writeStorage(DISMISS_KEY, String(Date.now()));
    emitInstall();
    return;
  }
  if (getInstallSnapshot().isIOS) {
    iosSheetOpen = true;
    emitInstall();
  }
}

export function closeIosSheet() {
  iosSheetOpen = false;
  emitInstall();
}

/** Hides the install card for the cooldown period (14 days). */
export function dismissInstall() {
  writeStorage(DISMISS_KEY, String(Date.now()));
  emitInstall();
}

export function useInstall() {
  return useSyncExternalStore(subscribeInstall, getInstallSnapshot, getInstallSnapshot);
}
