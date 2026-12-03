import { describe, expect, it } from 'vitest';
import {
  CALENDAR, MAX_SESSIONS, SESSION_CAP_MIN, WORKOUTS, applyCheck, applyGrad, dayPlan, deliveredFromMonths, fitWorkout, gradDue,
  holdAtWeek2, markSession, newPostpartum, ppCalories, ppStatus, programWeek, recoveryItems, sessionMinutes, type PpCheck, type Postpartum,
} from './postpartum';
import { addDays } from './time';

const T = '2026-12-03';
const strong: PpCheck = { gap: 'lt2', tension: 'firm', symptoms: [], walkMin: 30, bridges: 20, sidePlankSec: 30, balanceSec: 30 };
const cleared = (months: number, extra: Partial<Postpartum> = {}): Postpartum => ({ ...newPostpartum(T, months), cleared: true, ...extra });

describe('postpartum status and clearance', () => {
  it('is too early before 6 weeks (vaginal) and 8 weeks (C-section)', () => {
    expect(ppStatus(newPostpartum(T, 1), T)).toBe('early');
    expect(ppStatus({ ...newPostpartum(T, 1.6, 'csection'), cleared: true }, T)).toBe('early');
    expect(ppStatus({ ...newPostpartum(T, 1.6, 'vaginal'), cleared: true }, T)).toBe('check');
  });
  it('waits for a doctor’s clearance even when the weeks have passed', () => {
    expect(ppStatus(newPostpartum(T, 6), T)).toBe('awaiting');
  });
  it('months convert to a delivery date', () => {
    expect(deliveredFromMonths(T, 2)).toBe(addDays(T, -61));
  });
  it('the program only starts once cleared and the capacity checks are in', () => {
    const notCleared = applyCheck(newPostpartum(T, 4), strong, T);
    expect(notCleared.programStart).toBeUndefined();
    const p = applyCheck(cleared(4), { ...strong, bridges: undefined }, T);
    expect(p.programStart).toBeUndefined();
    expect(ppStatus(applyCheck(cleared(4), strong, T), T)).toBe('active');
  });
});

describe('session limits', () => {
  it('every workout fits in 30 minutes, every week, home and gym, with and without short sleep', () => {
    for (const track of ['home', 'gym'] as const)
      for (const k of ['A', 'B', 'C', 'D'] as const)
        for (const week of [1, 2, 3, 4])
          for (const sleep of [false, true]) expect(sessionMinutes(fitWorkout(WORKOUTS[track][k], week, sleep))).toBeLessThanOrEqual(SESSION_CAP_MIN);
  });
  it('never more than 3 sessions a day, each ≤ 30 min, and at most one strength workout', () => {
    const p = applyCheck(cleared(5, { sessionsPerDay: 3 }), strong, T);
    for (let d = 0; d < 28; d++) {
      const plan = dayPlan(p, addDays(T, d));
      expect(plan.length).toBeLessThanOrEqual(MAX_SESSIONS);
      expect(plan.filter((s) => s.kind === 'workout').length).toBeLessThanOrEqual(1);
      plan.forEach((s) => expect(s.minutes).toBeLessThanOrEqual(SESSION_CAP_MIN));
    }
    expect(dayPlan({ ...p, sessionsPerDay: 5 as 3 }, T).length).toBe(3);
  });
  it('before clearance there is no workout, only walks and breathing', () => {
    const plan = dayPlan({ ...newPostpartum(T, 3), sessionsPerDay: 3 }, T);
    expect(plan.map((s) => s.kind)).toEqual(['walk', 'breathing', 'walk']);
  });
  it('short sleep means one session and a set fewer', () => {
    const p = applyCheck(cleared(5, { sessionsPerDay: 3 }), { ...strong, bridges: 5 }, T);
    const plan = dayPlan(p, T, true);
    expect(plan).toHaveLength(1);
    const normal = dayPlan(p, T)[0].exercises!;
    expect(plan[0].exercises!.reduce((a, e) => a + e.sets, 0)).toBeLessThan(normal.reduce((a, e) => a + e.sets, 0));
  });
});

describe('program progression', () => {
  it('follows the 28-day calendar with day A first', () => {
    const p = applyCheck(cleared(5), { ...strong, bridges: 5 }, T);
    expect(dayPlan(p, T)[0].title).toMatch(/^Day A/);
    expect(CALENDAR.flat()).toHaveLength(28);
  });
  it('symptoms hold the plan at week 2 and skip the graduation test', () => {
    const p = applyCheck(cleared(5), { ...strong, symptoms: ['leaking'] }, T);
    expect(holdAtWeek2(p.check)).toBe(true);
    expect(programWeek(p, addDays(T, 25))).toBe(2);
    expect(gradDue(p, addDays(T, 27))).toBe(false);
  });
  it('a strong, symptom-free start 12+ weeks out begins at week 2', () => {
    const p = applyCheck(cleared(4), strong, T);
    expect(programWeek(p, T)).toBe(2);
  });
  it('passing graduates; failing repeats weeks 3–4', () => {
    const p = applyCheck(cleared(5), { ...strong, bridges: 5 }, T);
    const day27 = addDays(T, 26);
    expect(gradDue(p, day27)).toBe(true);
    expect(ppStatus(applyGrad(p, day27, true), day27)).toBe('graduated');
    const again = applyGrad(p, day27, false);
    expect(programWeek(again, day27)).toBe(3);
  });
  it('marks sessions per day and forgets after 14 days', () => {
    let p = markSession(cleared(5), T, 'walk1');
    expect(p.done?.[T]).toEqual(['walk1']);
    p = markSession(p, T, 'walk1');
    expect(p.done?.[T]).toEqual([]);
    p = markSession(markSession(p, T, 'x'), addDays(T, 20), 'y');
    expect(Object.keys(p.done!)).toEqual([addDays(T, 20)]);
  });
});

describe('recovery daily quest and calories', () => {
  it('is gentle and time-based before the program', () => {
    const items = recoveryItems(newPostpartum(T, 1), T, false);
    expect(items.every((i) => i.unit === 'min')).toBe(true);
    expect(items.find((i) => i.key === 'walk')!.target).toBeLessThanOrEqual(30);
  });
  it('pregnancy uses the gentle set too', () => {
    expect(recoveryItems(undefined, T, true).map((i) => i.unit)).toEqual(['min', 'min', 'min', 'min']);
  });
  it('grows with the program week', () => {
    const p = applyCheck(cleared(5), { ...strong, bridges: 5 }, T);
    const w1 = recoveryItems(p, T, false).find((i) => i.key === 'legs')!.target;
    const w3 = recoveryItems(p, addDays(T, 15), false).find((i) => i.key === 'legs')!.target;
    expect(w3).toBeGreaterThan(w1);
  });
  it('breastfeeding keeps calories at 1,800 or more with a small deficit', () => {
    expect(ppCalories(1700, 'lose', true)).toBe(1800);
    expect(ppCalories(2200, 'lose', true)).toBe(2300);
    expect(ppCalories(2200, 'lose', false)).toBe(1800);
  });
});
