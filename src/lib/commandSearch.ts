const OPEN_EVENT = 'ssf:open-search';
const RECENT_KEY = 'ssf.recentSearches';
const MAX_RECENT = 5;

export interface RecentSearch {
  label: string;
  to: string;
}

/** Open the command search dialog from anywhere (navbar icon, More sheet, shortcut). */
export function openCommandSearch(): void {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT));
}

export function onOpenCommandSearch(callback: () => void): () => void {
  window.addEventListener(OPEN_EVENT, callback);
  return () => window.removeEventListener(OPEN_EVENT, callback);
}

/** True when the key event came from a place where typing "/" must stay a normal character. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function getRecentSearches(): RecentSearch[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((r): r is RecentSearch => typeof r?.label === 'string' && typeof r?.to === 'string')
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

export function addRecentSearch(entry: RecentSearch): void {
  try {
    const next = [entry, ...getRecentSearches().filter((r) => r.to !== entry.to)].slice(0, MAX_RECENT);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Storage can be blocked (private mode). Recents are optional.
  }
}
