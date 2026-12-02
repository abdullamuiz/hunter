import { SYSTEM } from '@/data';
import type { XpState } from './types';

export const xpToNext = (level: number) => 400 + 100 * level;
export const MULT_CAP = SYSTEM.buffMultCap;

export interface XpResult<T extends XpState> { state: T; gained: number; levelsGained: number }

/** Apply an XP gain with a buff multiplier (capped ×1.3). Level-ups grant +2 stat points each. */
export function applyXp<T extends XpState>(s: T, amount: number, mult = 1): XpResult<T> {
  const m = Math.min(Math.max(mult, 0), MULT_CAP);
  const gained = Math.round(amount * m);
  let { level, xp, statPoints } = s;
  xp += gained;
  let levelsGained = 0;
  while (xp >= xpToNext(level)) {
    xp -= xpToNext(level);
    level += 1;
    levelsGained += 1;
    statPoints += SYSTEM.level.statPointsPerLevel;
  }
  return { state: { ...s, level, xp, totalXp: s.totalXp + gained, statPoints }, gained, levelsGained };
}

/** Reverse a gain (untick). Never drops below 0 within the level and never de-levels. */
export function removeXp<T extends XpState>(s: T, amount: number): T {
  const a = Math.round(amount);
  return { ...s, xp: Math.max(0, s.xp - a), totalXp: Math.max(0, s.totalXp - a) };
}

export function levelProgress(s: Pick<XpState, 'level' | 'xp'>): number {
  return Math.min(1, s.xp / xpToNext(s.level));
}
