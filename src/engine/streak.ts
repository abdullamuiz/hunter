import { addDays } from './time';
import { MAX_SHIELDS } from './dailyQuest';

export interface StreakState { streak: number; bestStreak: number; shields: number; lastMissDay?: string }
export type MissOutcome = 'counted' | 'shield' | 'break';

/** A counted day (claim or rest pass) adds one to the streak. */
export function countDay(s: StreakState): StreakState {
  const streak = s.streak + 1;
  return { ...s, streak, bestStreak: Math.max(s.bestStreak, streak) };
}

/**
 * Finalise one finished game day.
 * Missed: a shield freezes the streak, unless yesterday was also a miss (back-to-back always breaks).
 */
export function finalizeStreak(s: StreakState, day: string, counted: boolean): { state: StreakState; outcome: MissOutcome } {
  if (counted) return { state: s, outcome: 'counted' };
  const backToBack = s.lastMissDay === addDays(day, -1);
  if (s.shields > 0 && !backToBack) {
    return { state: { ...s, shields: s.shields - 1, lastMissDay: day }, outcome: 'shield' };
  }
  return { state: { ...s, streak: 0, lastMissDay: day }, outcome: 'break' };
}

export function addShield(shields: number): number {
  return Math.min(MAX_SHIELDS, shields + 1);
}
