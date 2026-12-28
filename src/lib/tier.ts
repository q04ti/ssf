/** Tier thresholds mirror the level rules in api.ts: Silver 150, Gold 300 total points. */
const SILVER = 150;
const GOLD = 300;

export interface TierProgress {
  /** 0 to 1 progress toward the next tier. */
  fraction: number;
  /** Short text such as "42 to Silver", or null at the top tier. */
  label: string | null;
  /** Tier name reached so far, for assistive text. */
  tier: 'Bronze' | 'Silver' | 'Gold';
}

/** Progress toward the next tier from total points. Tiers are shown by ring completion and labels only. */
export function getTierProgress(totalPoints: number): TierProgress {
  const total = Math.max(0, totalPoints || 0);
  if (total >= GOLD) return { fraction: 1, label: null, tier: 'Gold' };
  if (total >= SILVER) return { fraction: (total - SILVER) / (GOLD - SILVER), label: `${GOLD - total} to Gold`, tier: 'Silver' };
  return { fraction: total / SILVER, label: `${SILVER - total} to Silver`, tier: 'Bronze' };
}


/** Stage 0 below 2 weeks, then 1, 2, 3 at 2, 4 and 8 weeks. */
export function getFlameStage(weeks: number): 0 | 1 | 2 | 3 {
  if (weeks >= 8) return 3;
  if (weeks >= 4) return 2;
  if (weeks >= 2) return 1;
  return 0;
}
