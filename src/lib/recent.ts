/** Circulars published within this window count as new. */
export const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export function isRecent(iso: string): boolean {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  const age = Date.now() - t;
  return age >= 0 && age <= NEW_WINDOW_MS;
}

export function hasRecent(items: ReadonlyArray<{ published_at: string }> | undefined): boolean {
  return Boolean(items?.some((item) => isRecent(item.published_at)));
}
