import { DAILY_QUEST, RANKS, type DqItem, type DqKey, type DqUnit, type Rank } from '@/data';
import type { DailyQuestProgress } from './types';

/** Guardrail-derived flags that shape a day's quests. */
export interface QuestFlags {
  kneePain: number; // latest journal value 0–10
  thighTingling14Max: number; // max thigh tingling over 14 days
  runningLocked: boolean; // G6
  jointHotSwollen: boolean; // G4
}

export const NO_FLAGS: QuestFlags = { kneePain: 0, thighTingling14Max: 0, runningLocked: true, jointHotSwollen: false };

export interface QuestItem extends DqItem { substituted: boolean; reason?: string }

export const DQ_KEYS: DqKey[] = ['push', 'core', 'legs', 'walk'];

/** N and M use the S set. */
export function dqSetRank(rank: Rank): 'E' | 'D' | 'C' | 'B' | 'A' | 'S' {
  return RANKS.indexOf(rank) >= RANKS.indexOf('S') ? 'S' : (rank as 'E' | 'D' | 'C' | 'B' | 'A');
}

export function baseItems(rank: Rank): DqItem[] {
  return DAILY_QUEST.ranks[dqSetRank(rank)];
}

/** Same target, safer move (G7c). Substitutions never raise volume. */
export function applySubstitutions(items: DqItem[], f: QuestFlags): QuestItem[] {
  return items.map((it) => {
    const swap = (reason: string): QuestItem => {
      const alt = it.alt!;
      return { ...it, label: alt.label, target: alt.target ?? it.target, unit: alt.unit ?? it.unit, substituted: true, reason };
    };
    if (it.key === 'legs' && (f.kneePain >= 4 || f.jointHotSwollen))
      return it.alt ? swap('knee care') : { ...it, label: 'Glute bridges', substituted: true, reason: 'knee care' };
    if (it.key === 'core' && it.unit === 'reps' && f.thighTingling14Max > 2 && it.alt) return swap('thigh-nerve care');
    if (it.key === 'walk' && f.runningLocked && it.alt) return swap('running locked');
    return { ...it, substituted: false };
  });
}

export function questItems(rank: Rank, f: QuestFlags): QuestItem[] {
  return applySubstitutions(baseItems(rank), f);
}

export function stepsFor(unit: DqUnit): [number, number] {
  return DAILY_QUEST.steps[unit];
}

export function itemPct(value: number, target: number): number {
  return target > 0 ? Math.min(1, value / target) : 1;
}

export function overallPct(p: DailyQuestProgress, items: QuestItem[]): number {
  return items.reduce((a, it) => a + itemPct(p[it.key], it.target), 0) / items.length;
}

export function isComplete(p: DailyQuestProgress, items: QuestItem[]): boolean {
  return items.every((it) => p[it.key] >= it.target);
}

export type ClaimState = 'incomplete' | 'claimable' | 'claimed' | 'locked' | 'excused';

export function claimState(p: DailyQuestProgress, items: QuestItem[], penaltyActive: boolean): ClaimState {
  if (p.claimed) return 'claimed';
  if (p.excused) return 'excused';
  if (penaltyActive) return 'locked';
  return isComplete(p, items) ? 'claimable' : 'incomplete';
}

export function isClaimable(p: DailyQuestProgress, items: QuestItem[], penaltyActive: boolean): boolean {
  return claimState(p, items, penaltyActive) === 'claimable';
}

/** Add to a counter (never below 0). km rounded to 0.1. */
export function addToCounter(p: DailyQuestProgress, key: DqKey, delta: number): DailyQuestProgress {
  const v = Math.max(0, Math.round((p[key] + delta) * 10) / 10);
  return { ...p, [key]: v };
}

export const emptyProgress = (): DailyQuestProgress => ({
  push: 0, core: 0, legs: 0, walk: 0, claimed: false, excused: false, substitutions: [],
});

export const MAX_SHIELDS = 2;

export interface ClaimRewards { xp: number; gold: number; statPoints: number; shield: number; recoveryGold: number }

/** Fixed claim rewards: Status Recovery (+1 shield, or +30 gold if full), +3 stat points, +60 XP, +40 gold. */
export function claimRewards(shields: number): ClaimRewards {
  const r = DAILY_QUEST.rewards;
  const full = shields >= MAX_SHIELDS;
  return { xp: r.xp, gold: r.gold, statPoints: r.statPoints, shield: full ? 0 : 1, recoveryGold: full ? 30 : 0 };
}

/** Hidden Quest: from C-Rank, every counter ≥ 200%, once per week, blocked when knee pain ≥ 3. */
export function hiddenQuestTriggered(
  p: DailyQuestProgress, items: QuestItem[], rank: Rank, kneePain: number, weekKey: string, lastWeek?: string,
): boolean {
  if (RANKS.indexOf(rank) < RANKS.indexOf(DAILY_QUEST.hiddenQuest.unlockRank)) return false;
  if (kneePain >= 3) return false;
  if (lastWeek === weekKey) return false;
  return items.every((it) => p[it.key] >= it.target * DAILY_QUEST.hiddenQuest.multiplier);
}
