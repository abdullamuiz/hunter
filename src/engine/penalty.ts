import { DAILY_QUEST } from '@/data';
import type { PenaltyState } from './types';

export const inactivePenalty = (): PenaltyState => ({ active: false, done: false, mode: 'walk' });

/** Knee pain ≥ 4 or a hot/swollen joint → 10 min seated mobility instead of walking. */
export function penaltyMode(kneePain: number, jointHotSwollen: boolean): 'walk' | 'mobility' {
  return kneePain >= 4 || jointHotSwollen ? 'mobility' : 'walk';
}

export function activatePenalty(kneePain: number, jointHotSwollen: boolean): PenaltyState {
  return { active: true, done: false, mode: penaltyMode(kneePain, jointHotSwollen) };
}

export function penaltyMinutes(mode: PenaltyState['mode']): number {
  return mode === 'walk' ? DAILY_QUEST.penaltyQuest.default.minutes : DAILY_QUEST.penaltyQuest.kneeMode.minutes;
}

export function penaltyLabel(mode: PenaltyState['mode']): string {
  return mode === 'walk' ? DAILY_QUEST.penaltyQuest.default.label : DAILY_QUEST.penaltyQuest.kneeMode.label;
}

export function startPenalty(p: PenaltyState, now: number): PenaltyState {
  if (!p.active || p.startedAt !== undefined) return p;
  return { ...p, startedAt: now };
}

export function penaltyRemainingMs(p: PenaltyState, now: number): number {
  const total = penaltyMinutes(p.mode) * 60_000;
  if (p.startedAt === undefined) return total;
  return Math.max(0, total - (now - p.startedAt));
}

export function canSurvive(p: PenaltyState, now: number): boolean {
  return p.active && p.startedAt !== undefined && penaltyRemainingMs(p, now) === 0;
}

/** Survival rewards: +40 XP, +3 stat points, loot box. No recovery (no shield). */
export const PENALTY_REWARDS = { xp: DAILY_QUEST.penaltyQuest.rewards.xp, statPoints: DAILY_QUEST.penaltyQuest.rewards.statPoints };

export function survivePenalty(p: PenaltyState, now: number): PenaltyState | null {
  if (!canSurvive(p, now)) return null;
  return { ...p, active: false, done: true };
}
