import { SYSTEM } from '@/data';
import type { Habit } from './types';

const H = SYSTEM.shadowHabits;

export const initialHabits = (): Habit[] => H.habits.map((h) => ({ id: h.id, streakDays: 0, risen: false, missedInRow: 0 }));

export type HabitEvent = { type: 'risen' | 'faded'; habitId: string };

/** Finalise a day for one habit. 30 consecutive days → shadow rises; risen shadows fade after 3 misses in a row. */
export function finalizeHabit(h: Habit, done: boolean, day: string): { habit: Habit; event?: HabitEvent } {
  if (done) {
    const streakDays = h.streakDays + 1;
    if (!h.risen && streakDays >= H.riseAfterDays)
      return { habit: { ...h, streakDays, risen: true, risenAt: day, missedInRow: 0 }, event: { type: 'risen', habitId: h.id } };
    return { habit: { ...h, streakDays, missedInRow: 0 } };
  }
  if (!h.risen) return { habit: { ...h, streakDays: 0, missedInRow: h.missedInRow + 1 } };
  const missed = h.missedInRow + 1;
  if (missed >= H.fadeAfterMissedDays)
    return { habit: { ...h, streakDays: 0, risen: false, risenAt: undefined, missedInRow: 0 }, event: { type: 'faded', habitId: h.id } };
  return { habit: { ...h, missedInRow: missed } };
}

/** Days shown on the x/30 bar: finalised streak plus today if ticked. */
export function habitProgressDays(h: Habit, tickedToday: boolean): number {
  return h.streakDays + (tickedToday && !h.risen ? 1 : 0);
}

/** Risen shadows pay a +50% autopilot bonus when ticked. */
export function habitTickXp(habitId: string, risen: boolean): number {
  const def = H.habits.find((x) => x.id === habitId);
  if (!def) return 0;
  return Math.round(def.xp * (risen ? 1 + H.passiveXpShare : 1));
}

export function risenCount(habits: Habit[]): number {
  return habits.filter((h) => h.risen).length;
}

export function habitName(id: string): string {
  return H.habits.find((x) => x.id === id)?.name ?? id;
}
