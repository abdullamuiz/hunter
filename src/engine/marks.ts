// Penalty Marks: what happens when a Penalty Zone is not survived.
// Firm, never cruel: marks never touch rank, level, streak shields or owned items, and never involve food.
import { addDays, diffDays } from './time';
import type { DailyQuestProgress } from './types';

export const MAX_MARKS = 3;
/** Claim this many Daily Quests in a row to clear one mark. */
export const REDEMPTION_DAYS = 3;
/** Gold sealed while marked is lost after this many days. */
export const SEAL_DAYS = 7;
/** XP multiplier while any mark is pending (WEAKENED). */
export const MARK_XP_MULT = 0.5;
/** Extra effort: every Daily Quest item at 150 % clears one mark (max one per day). */
export const EFFORT_MULT = 1.5;

export interface SealedGold { gold: number; day: string }
export interface Marks { count: number; redemption: number; sealed: SealedGold[]; effortDay?: string }

export const emptyMarks = (): Marks => ({ count: 0, redemption: 0, sealed: [] });
export const markCount = (m?: Marks) => m?.count ?? 0;
export const sealedTotal = (m?: Marks) => (m?.sealed ?? []).reduce((n, s) => n + s.gold, 0);

export type MarkEvent =
  | { type: 'mark'; day: string; count: number }
  | { type: 'redeemed'; day: string; released: number; count: number }
  | { type: 'sealExpired'; day: string; lost: number };

/** Remove one mark. When the last one goes, every sealed coin is released. */
export function clearMark(m: Marks): { marks: Marks; released: number } {
  if (m.count <= 0) return { marks: m, released: 0 };
  const count = m.count - 1;
  if (count > 0) return { marks: { ...m, count, redemption: 0 }, released: 0 };
  return { marks: { ...m, count: 0, redemption: 0, sealed: [] }, released: sealedTotal(m) };
}

/** Put earned gold in the vault while marked. */
export function sealGold(m: Marks, gold: number, day: string): Marks {
  if (gold <= 0) return m;
  return { ...m, sealed: [...m.sealed, { gold, day }] };
}

/**
 * Close one finished game day for the marks system.
 * - An unsurvived Penalty Zone that day → +1 mark (max 3), redemption resets.
 * - Otherwise, while marked: a claimed day counts towards redemption (3 in a row clears a mark); a miss resets it.
 * - Sealed gold older than SEAL_DAYS is lost.
 */
export function finalizeMarksDay(m0: Marks | undefined, day: string, o: { counted: boolean; penaltyUnsurvived: boolean; rest?: boolean }): { marks: Marks; released: number; events: MarkEvent[] } {
  let m = m0 ?? emptyMarks();
  let released = 0;
  const events: MarkEvent[] = [];
  if (o.penaltyUnsurvived) {
    m = { ...m, count: Math.min(MAX_MARKS, m.count + 1), redemption: 0 };
    events.push({ type: 'mark', day, count: m.count });
  } else if (m.count > 0 && !o.rest) {
    if (o.counted) {
      m = { ...m, redemption: m.redemption + 1 };
      if (m.redemption >= REDEMPTION_DAYS) {
        const r = clearMark(m);
        m = r.marks;
        released = r.released;
        events.push({ type: 'redeemed', day, released, count: m.count });
      }
    } else m = { ...m, redemption: 0 };
  }
  const next = addDays(day, 1);
  const lost = m.sealed.filter((s) => diffDays(next, s.day) >= SEAL_DAYS).reduce((n, s) => n + s.gold, 0);
  if (lost > 0) {
    m = { ...m, sealed: m.sealed.filter((s) => diffDays(next, s.day) < SEAL_DAYS) };
    events.push({ type: 'sealExpired', day, lost });
  }
  return { marks: m, released, events };
}

/** Extra effort: every Daily Quest counter at ≥ 150 % of its target. */
export function effortMet(p: DailyQuestProgress, targets: { key: 'push' | 'core' | 'legs' | 'walk'; target: number }[]): boolean {
  return targets.length > 0 && targets.every((t) => p[t.key] >= Math.ceil(t.target * EFFORT_MULT * 10) / 10);
}
