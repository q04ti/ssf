/** Circulars published within this window count as new. */
export const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function isRecent(iso: string): boolean {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  const age = Date.now() - t;
  return age >= 0 && age <= NEW_WINDOW_MS;
}

/** True when a circular is within the new window and, if `seenAt` (ms) is given, published after it. */
export function hasRecent(items: ReadonlyArray<{ published_at: string }> | undefined, seenAt = 0): boolean {
  return Boolean(items?.some((item) => isRecent(item.published_at) && new Date(item.published_at).getTime() > seenAt));
}

const seenKey = (unitId: string) => `ssf:circulars-seen:${unitId}`;

export function getCircularsSeen(unitId: string): number {
  try {
    return Number(localStorage.getItem(seenKey(unitId))) || 0;
  } catch {
    return 0;
  }
}

export function markCircularsSeen(unitId: string): void {
  try {
    localStorage.setItem(seenKey(unitId), String(Date.now()));
  } catch {
    // Storage unavailable (private mode): the dot just returns next visit.
  }
}
