import { SYSTEM, type FastStage } from '@/data';
import { HOUR_MS, cutoffInstant, inWindow, isAfterCutoff } from './time';
import type { Fast } from './types';

const F = SYSTEM.fasting;
export const STAGES: FastStage[] = F.stages;
export const XP_CAP_HOURS = F.xpCapHours;
export const BREAK_NOW_HOURS = F.breakNowHours;
export const MIN_CUPS = F.minCupsDuringFast;

export function startFast(at: number): Fast {
  return { startedAt: at, cupsDuring: 0, stagesAwarded: [], inWindowBonus: false, clean: false };
}

export function fastHours(f: Fast, now: number): number {
  const end = f.endedAt ?? now;
  return Math.max(0, (end - f.startedAt) / HOUR_MS);
}

export interface StageEval { award: FastStage[]; pending: FastStage[]; paused: FastStage[] }

/**
 * Which stages pay now. XP only at 12/16/18/20 h (nothing past 20 h). Stages need ≥ 4 cups during the fast;
 * until then they are pending and pay the moment the 4th cup is logged. While G1 (fast loss) is active,
 * stages above 16 h are paused.
 */
export function evaluateStages(f: Fast, now: number, g1Active = false): StageEval {
  const h = Math.min(fastHours(f, now), XP_CAP_HOURS);
  const due = STAGES.filter((s) => s.h <= h && !f.stagesAwarded.includes(s.h));
  const paused = g1Active ? due.filter((s) => s.h > 16) : [];
  const eligible = due.filter((s) => !paused.includes(s));
  if (f.cupsDuring < MIN_CUPS) return { award: [], pending: eligible, paused };
  return { award: eligible, pending: [], paused };
}

export function markAwarded(f: Fast, stages: FastStage[]): Fast {
  return { ...f, stagesAwarded: [...f.stagesAwarded, ...stages.map((s) => s.h)].sort((a, b) => a - b) };
}

export function addCupToFast(f: Fast): Fast {
  return { ...f, cupsDuring: f.cupsDuring + 1 };
}

export const shouldBreakNow = (f: Fast, now: number) => !f.endedAt && fastHours(f, now) >= BREAK_NOW_HOURS;
export const stealthActive = (f: Fast | undefined, now: number) => !!f && !f.endedAt && fastHours(f, now) >= 12;

export function nextStage(f: Fast, now: number): FastStage | undefined {
  const h = fastHours(f, now);
  return STAGES.find((s) => s.h > h);
}

export interface EndResult { fast: Fast; windowBonusXp: number; clean: boolean; reverseXp: number }

/**
 * End a fast. Break inside the eating window after ≥ 12 h → +20 XP. SOS keeps earned XP (no penalty).
 * Late food (after cut-off) loses that night's stealth XP. Clean = ≥ 16 h with the water condition met.
 */
export function endFast(f: Fast, now: number, by: Fast['endedBy'], eatWindow: { start: string; end: string }): EndResult {
  const h = fastHours(f, now);
  const waterOk = f.cupsDuring >= MIN_CUPS;
  const clean = by !== 'late_food' && h >= F.cleanFast.minHours && waterOk;
  const windowBonus = by === 'break' && h >= F.windowBreakBonus.minHours && inWindow(now, eatWindow);
  const reverseXp = by === 'late_food' ? f.stagesAwarded.reduce((a, sh) => a + (STAGES.find((s) => s.h === sh)?.xp ?? 0), 0) : 0;
  return {
    fast: { ...f, endedAt: now, endedBy: by, clean, inWindowBonus: windowBonus, stagesAwarded: by === 'late_food' ? [] : f.stagesAwarded },
    windowBonusXp: windowBonus ? F.windowBreakBonus.xp : 0,
    clean,
    reverseXp,
  };
}

/** Auto-start at the cut-off if no fast is running and nothing was eaten after the cut-off. */
export function autoStartAt(now: number, cutoff: string, active: Fast | undefined, lastFoodAt?: number): number | null {
  if (active && !active.endedAt) return null;
  if (!isAfterCutoff(now, cutoff)) return null;
  const c = cutoffInstant(now, cutoff);
  if (now < c) return null;
  if (lastFoodAt !== undefined && lastFoodAt >= c) return null;
  if (active?.endedAt && active.endedAt >= c) return null;
  return c;
}

export const HUNGER_SOS_LABEL = F.hungerSos.label;
