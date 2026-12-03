import { MAX_SHIELDS } from './dailyQuest';
import { weekdayOfKey } from './time';
import type { DayLog, GameState, Settings } from './types';

// Committed training days, Penalty Escape Shields, the 14-day gate unlock and the menu-deviation rule.

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const MIN_QUEST_DAYS = 3;
/** Ready-made commitments (0 = Sunday … 6 = Saturday; the week starts Saturday). Friday is the first day off. */
export const COMMIT_PRESETS: Record<3 | 5 | 6 | 7, number[]> = {
  3: [1, 3, 6],
  5: [0, 1, 2, 3, 6],
  6: [0, 1, 2, 3, 4, 6],
  7: ALL_DAYS,
};

/** Quest days the hunter committed to. Missing (profiles made before commitments) = every day, as before. */
export function questDaysOf(st: Pick<Settings, 'questDays'>): number[] {
  return st.questDays && st.questDays.length >= MIN_QUEST_DAYS ? st.questDays : ALL_DAYS;
}

export const isQuestDay = (questDays: number[], day: string) => questDays.includes(weekdayOfKey(day));

/** Escape shields per week: 6–7 days → 2, 5 days → 1, fewer → 0 (rest days are already built in). */
export function escapeAllowance(daysPerWeek: number): number {
  if (daysPerWeek >= 6) return 2;
  if (daysPerWeek === 5) return 1;
  return 0;
}

export interface EscapeState { weekKey: string; used: number }

export function escapesLeft(e: EscapeState | undefined, weekKey: string, allowance: number): number {
  const used = e?.weekKey === weekKey ? e.used : 0;
  return Math.max(0, allowance - used);
}

/** What the last Penalty Zone cost, so an escape can undo it (the day becomes a rest day). */
export interface MissRecord {
  day: string;
  reason: 'quest' | 'menu';
  streakBefore: number;
  shieldUsed: boolean;
  runBefore: number;
}

// ---- Gate unlock: 14 days in a row with every committed quest day kept, and 1,500 XP. ----
export const GATE_UNLOCK_DAYS = 14;
export const GATE_UNLOCK_XP = 1500;

export interface CleanRun { count: number; lastDay?: string }

/** A finished day keeps the run if it was a rest day, or the quest was claimed or excused. */
export function dayKept(questDays: number[], day: string, log: DayLog | undefined): boolean {
  if (!isQuestDay(questDays, day)) return true;
  return !!log && (log.dailyQuest.claimed || log.dailyQuest.excused);
}

/** Gates are open once earned. Hunters who already cleared a gate or rank above E before this rule keep them. */
export function gatesOpen(g: Pick<GameState, 'gatesUnlocked' | 'counters' | 'rank' | 'cleanRun' | 'totalXp'>): boolean {
  if (g.gatesUnlocked) return true;
  if (g.gatesUnlocked === undefined && g.counters.gates > 0) return true;
  if (g.rank !== 'E') return true;
  return (g.cleanRun?.count ?? 0) >= GATE_UNLOCK_DAYS && g.totalXp >= GATE_UNLOCK_XP;
}

export function gateUnlockProgress(g: Pick<GameState, 'cleanRun' | 'totalXp'>) {
  const days = Math.min(GATE_UNLOCK_DAYS, g.cleanRun?.count ?? 0);
  const xp = Math.min(GATE_UNLOCK_XP, g.totalXp);
  return { days, xp, daysNeeded: GATE_UNLOCK_DAYS, xpNeeded: GATE_UNLOCK_XP, ready: days >= GATE_UNLOCK_DAYS && xp >= GATE_UNLOCK_XP };
}

// ---- Menu deviation: 4 off-plan days in a row open the Penalty Zone (a walk, never less food). ----
export const MENU_DEVIATION_DAYS = 4;

/** An honest "I went off plan" day. A planned Reward (bonus) meal never counts as off plan. */
export function offPlanDay(log: DayLog | undefined): boolean {
  if (!log?.offPlan) return false;
  return !(log.meals ?? []).some((m) => m.reward && m.eatenAt);
}

/**
 * The menu rule is off whenever food pressure could hurt: pregnancy, postpartum or breastfeeding,
 * an eating-disorder history, or diabetes (meal timing is medical there).
 */
export function menuRuleOn(p: { lifeStage?: string; eatingHistory?: boolean; diabetes?: boolean; pregnancy?: boolean }): boolean {
  if (p.lifeStage && p.lifeStage !== 'none') return false;
  return !p.eatingHistory && !p.diabetes && !p.pregnancy;
}

/**
 * Spend an escape shield on today's Penalty Zone. The missed day becomes a rest day:
 * the streak and the gate run are restored, and a streak shield used on that miss comes back.
 */
export function escapeGame(g: GameState, weekKey: string, allowance: number): GameState | null {
  if (escapesLeft(g.escapes, weekKey, allowance) <= 0) return null;
  const used = g.escapes?.weekKey === weekKey ? g.escapes.used : 0;
  let next: GameState = { ...g, escapes: { weekKey, used: used + 1 } };
  const m = g.lastMiss;
  if (m?.reason === 'menu') return { ...next, lastMiss: undefined };
  if (m) {
    const streak = m.shieldUsed ? g.streak : m.streakBefore + g.streak;
    next = {
      ...next,
      streak,
      bestStreak: Math.max(g.bestStreak, streak),
      shields: m.shieldUsed ? Math.min(MAX_SHIELDS, g.shields + 1) : g.shields,
      lastMissDay: g.lastMissDay === m.day ? undefined : g.lastMissDay,
      cleanRun: { ...g.cleanRun, count: m.runBefore + (g.cleanRun?.count ?? 0) },
      lastMiss: undefined,
    };
  }
  return next;
}
