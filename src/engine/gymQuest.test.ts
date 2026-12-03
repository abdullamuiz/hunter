import { describe, expect, it } from 'vitest';
import { GYM_MOVES, gymItems, routineFromPicks, routineReady, safeRoutine, slotMoves, slotOf } from './gymQuest';
import { NO_FLAGS } from './dailyQuest';
import { daysToCheck, nextCheckFrom, rankCheckDue, rankCheckNext } from './rankCheck';
import type { BodyCtx } from './baseline';

const ctx = (p: Omit<Partial<BodyCtx>, 'flags'> & { flags?: Partial<BodyCtx['flags']> } = {}): BodyCtx =>
  ({ bmi: 24, age: 30, equipment: [], ...p, flags: { gout: false, knee: false, nerve: false, other: '', ...p.flags } });
const R = { push: ['chest_press', 'lat_pulldown'], legs: ['leg_press'], core: ['pallof'] };

describe('gym Daily Quest', () => {
  it('every gym move sits in a slot, and every body keeps options in every slot', () => {
    expect(GYM_MOVES.every((m) => slotOf(m))).toBe(true);
    for (const c of [ctx(), ctx({ bmi: 42 }), ctx({ bmi: 36, flags: { knee: true, nerve: true, back: true, shoulder: true } }), ctx({ flags: { pregnancy: true } }), ctx({ age: 70, flags: { heart: true } })])
      for (const slot of ['push', 'legs', 'core'] as const) expect(slotMoves(slot, c).some((x) => !x.block)).toBe(true);
  });

  it('holds back unsafe moves: deep knee bends with a knee flag, benches at BMI 40+', () => {
    const knee = slotMoves('legs', ctx({ flags: { knee: true } }));
    expect(knee.find((x) => x.move.id === 'goblet_squat')!.block).toMatch(/knee/);
    expect(slotMoves('push', ctx({ bmi: 41 })).find((x) => x.move.id === 'db_bench')!.block).toBeTruthy();
  });

  it('a routine needs 1–3 moves in every slot', () => {
    expect(routineReady(R)).toBe(true);
    expect(routineReady({ ...R, core: [] })).toBe(false);
    expect(routineReady({ ...R, push: ['chest_press', 'db_bench', 'lat_pulldown', 'seated_row'] })).toBe(false);
  });

  it('builds the fixed rank targets on the hunter’s own moves; walk stays the home walk', () => {
    const it = gymItems('E', R, NO_FLAGS);
    expect(it.map((i) => [i.key, i.target, i.unit])).toEqual([['push', 30, 'reps'], ['core', 30, 'reps'], ['legs', 30, 'reps'], ['walk', 3, 'km']]);
    expect(it[0].label).toBe('Upper body: Chest press machine, Lat pulldown');
    expect(gymItems('C', R, NO_FLAGS)[0].target).toBe(60);
    expect(gymItems('M', R, NO_FLAGS)[0].target).toBe(120); // N and M use the S set
  });

  it('knee pain swaps the legs line, same target', () => {
    const legs = gymItems('D', R, { ...NO_FLAGS, kneePain: 5 }).find((i) => i.key === 'legs')!;
    expect(legs).toMatchObject({ substituted: true, target: 40, reason: 'knee care' });
  });

  it('a new health flag drops held-back moves from the routine', () => {
    const r = safeRoutine({ ...R, legs: ['leg_press', 'goblet_squat'] }, ctx({ flags: { knee: true } }));
    expect(r.legs).toEqual(['leg_press']);
  });

  it('prefills from baseline gym picks', () => {
    expect(routineFromPicks(['chest_press', 'leg_press', 'cable_crunch', 'seated_row', 'bike'])).toEqual({ push: ['chest_press', 'seated_row'], legs: ['leg_press'], core: ['cable_crunch'] });
  });
});

describe('Rank Check timing', () => {
  it('first offer 12 weeks after the program start, then 12 weeks after each check or skip', () => {
    expect(rankCheckNext(undefined, '2026-12-05')).toBe('2027-02-27');
    expect(rankCheckDue(undefined, '2026-12-05', '2027-02-26')).toBe(false);
    expect(rankCheckDue(undefined, '2026-12-05', '2027-02-27')).toBe(true);
    expect(daysToCheck(undefined, '2026-12-05', '2027-02-20')).toBe(7);
    const st = { nextDay: nextCheckFrom('2027-03-01'), history: [] };
    expect(rankCheckDue(st, '2026-12-05', '2027-03-02')).toBe(false);
  });
});
