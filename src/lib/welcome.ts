const KEY = 'ssf:welcome:v1';
// Used only when localStorage is unavailable, so the dialog shows at most once per page session.
let shownThisSession = false;

/** True when this visitor has not yet seen (and closed) the onboarding flow. */
export function shouldShowWelcome(): boolean {
  if (shownThisSession) return false;
  try {
    return window.localStorage.getItem(KEY) !== '1';
  } catch {
    return true;
  }
}

export function markWelcomeSeen(): void {
  shownThisSession = true;
  try {
    window.localStorage.setItem(KEY, '1');
  } catch {
    /* storage unavailable: the module flag covers this page session */
  }
}
