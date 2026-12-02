import { describe, expect, it } from 'vitest';
import { addCup, cupTarget, hydroStatus, lowWaterAt17, maxCups, removeCup } from './hydration';
import { addCupToFast, autoStartAt, endFast, evaluateStages, fastHours, markAwarded, nextStage, shouldBreakNow, startFast, stealthActive } from './fasting';
import { HOUR_MS } from './time';

const mv = (iso: string) => Date.parse(iso + '+05:00');
const H = HOUR_MS;
const win = { start: '12:30', end: '14:00' };

describe('hydration', () => {
  it('targets: 12 training / 10 rest, +2 cups under G1, +1 per 3 VIT focus', () => {
    expect(cupTarget({ trainingDay: true })).toBe(12);
    expect(cupTarget({ trainingDay: false })).toBe(10);
    expect(cupTarget({ trainingDay: false, g1Active: true })).toBe(12);
    expect(cupTarget({ trainingDay: true, vitFocus: 7 })).toBe(14);
  });
  it('+5 XP per cup up to target, 0 above', () => {
    expect(addCup(0, 12, 600, false).xp).toBe(5);
    expect(addCup(12, 12, 600, false).xp).toBe(0);
  });
  it('target hit pays +30 and HYDRATED only before 17:00', () => {
    const before = addCup(11, 12, 16 * 60 + 59, false);
    expect(before.targetBonus).toBe(30);
    expect(before.hydratedBuff).toBe(true);
    const after = addCup(11, 12, 17 * 60, false);
    expect(after.targetBonus).toBe(30);
    expect(after.hydratedBuff).toBe(false);
  });
  it('caps logging at target + 8 with a gentle message', () => {
    expect(maxCups(12)).toBe(20);
    const r = addCup(20, 12, 600, true);
    expect(r.capped).toBe(true);
    expect(r.cups).toBe(20);
    expect(r.message).toMatch(/plenty/);
  });
  it('removing the target cup reverses its XP and the target bonus', () => {
    expect(removeCup(12, 12).reverseKeys).toEqual(['cup:12', 'cup:target']);
    expect(removeCup(0, 12).cups).toBe(0);
  });
  it('status labels and the G2 17:00 check', () => {
    expect(hydroStatus(0, 12)).toMatch(/DEHYDRATED/);
    expect(hydroStatus(12, 12)).toBe('TARGET HIT');
    expect(lowWaterAt17(5, 12, 17 * 60)).toBe(true);
    expect(lowWaterAt17(6, 12, 17 * 60)).toBe(false);
    expect(lowWaterAt17(0, 12, 16 * 60)).toBe(false);
  });
});

describe('fasting (Stealth Mode)', () => {
  const t0 = mv('2026-12-02T20:00:00');
  it('stages unlock at 12/16/18/20 h only once ≥ 4 cups were logged (deferred payout)', () => {
    let f = startFast(t0);
    const dry = evaluateStages(f, t0 + 16.5 * H);
    expect(dry.award).toEqual([]);
    expect(dry.pending.map((s) => s.h)).toEqual([12, 16]);
    for (let i = 0; i < 4; i++) f = addCupToFast(f);
    expect(evaluateStages(f, t0 + 16.5 * H).award.map((s) => s.xp)).toEqual([20, 40]);
  });
  it('no XP beyond 20 h', () => {
    let f = startFast(t0);
    f = { ...f, cupsDuring: 6 };
    const e = evaluateStages(f, t0 + 30 * H);
    expect(e.award.map((s) => s.h)).toEqual([12, 16, 18, 20]);
    f = markAwarded(f, e.award);
    expect(evaluateStages(f, t0 + 40 * H).award).toEqual([]);
  });
  it('G1 pauses stage XP above 16 h', () => {
    const f = { ...startFast(t0), cupsDuring: 5 };
    const e = evaluateStages(f, t0 + 19 * H, true);
    expect(e.award.map((s) => s.h)).toEqual([12, 16]);
    expect(e.paused.map((s) => s.h)).toEqual([18]);
  });
  it('24 h → break-now flag; stealth buff from 12 h', () => {
    const f = startFast(t0);
    expect(shouldBreakNow(f, t0 + 23.9 * H)).toBe(false);
    expect(shouldBreakNow(f, t0 + 24 * H)).toBe(true);
    expect(stealthActive(f, t0 + 12 * H)).toBe(true);
    expect(nextStage(f, t0 + 13 * H)?.h).toBe(16);
  });
  it('breaking inside the eating window after ≥ 12 h pays +20; clean needs ≥ 16 h and water', () => {
    const f = { ...startFast(mv('2026-12-02T20:00:00')), cupsDuring: 4 };
    const r = endFast(f, mv('2026-12-03T13:00:00'), 'break', win);
    expect(r.windowBonusXp).toBe(20);
    expect(r.clean).toBe(true);
    expect(fastHours(r.fast, 0)).toBe(17);
  });
  it('a dry 17 h fast is not clean', () => {
    const r = endFast(startFast(mv('2026-12-02T20:00:00')), mv('2026-12-03T13:00:00'), 'break', win);
    expect(r.clean).toBe(false);
  });
  it('Hunger SOS ends without penalty and keeps XP, no window bonus', () => {
    const f = markAwarded({ ...startFast(t0), cupsDuring: 4 }, [{ h: 12, name: 'Stealth I', xp: 20 }]);
    const r = endFast(f, mv('2026-12-03T13:00:00'), 'sos', win);
    expect(r.fast.stagesAwarded).toEqual([12]);
    expect(r.windowBonusXp).toBe(0);
    expect(r.reverseXp).toBe(0);
  });
  it('late food loses that night’s stealth XP', () => {
    const f = markAwarded({ ...startFast(t0), cupsDuring: 4 }, [{ h: 12, name: 'Stealth I', xp: 20 }]);
    const r = endFast(f, t0 + 13 * H, 'late_food', win);
    expect(r.reverseXp).toBe(20);
    expect(r.fast.stagesAwarded).toEqual([]);
    expect(r.clean).toBe(false);
  });
  it('auto-starts at the 20:00 cut-off if nothing was eaten after it', () => {
    expect(autoStartAt(mv('2026-12-02T21:00:00'), '20:00', undefined)).toBe(t0);
    expect(autoStartAt(mv('2026-12-03T01:00:00'), '20:00', undefined)).toBe(t0);
    expect(autoStartAt(mv('2026-12-02T19:00:00'), '20:00', undefined)).toBeNull();
    expect(autoStartAt(mv('2026-12-02T21:00:00'), '20:00', undefined, mv('2026-12-02T20:30:00'))).toBeNull();
    expect(autoStartAt(mv('2026-12-02T21:00:00'), '20:00', startFast(mv('2026-12-02T19:00:00')))).toBeNull();
  });
});
