import { describe, expect, it } from 'vitest';
import {
  ALL_DAYS, COMMIT_PRESETS, escapeAllowance, escapeGame, escapesLeft, gatesOpen, gateUnlockProgress, isQuestDay, menuRuleOn, offPlanDay, questDaysOf,
} from './commitment';
import { initialGame } from './initial';
import { newDayLog, rollover } from './rollover';
import { initialHabits } from './shadows';
import type { DayLog, GameState } from './types';

const mv = (iso: string) => Date.parse(iso + '+05:00');
const TD = [6, 1, 3];
// 2026-12-05 is a Saturday. Week of Sat 05 – Fri 11.
const THREE = COMMIT_PRESETS[3]; // Mon, Wed, Sat

function log(date: string, patch: Partial<DayLog> = {}, dq: Partial<DayLog['dailyQuest']> = {}): DayLog {
  const d = { ...newDayLog(date, TD), ...patch };
  d.dailyQuest = { ...d.dailyQuest, ...dq };
  return d;
}

function run(game: GameState, days: Record<string, DayLog>, iso: string, o: { questDays?: number[]; menuRule?: boolean } = {}) {
  return rollover({ game, habits: initialHabits(), days, now: mv(iso), trainingDays: TD, kneePain: 0, jointHotSwollen: false, ...o });
}

describe('commitment and escape shields', () => {
  it('3 days → 0 shields, 5 → 1, 6 or 7 → 2', () => {
    expect([3, 4, 5, 6, 7].map(escapeAllowance)).toEqual([0, 0, 1, 2, 2]);
    expect(Object.values(COMMIT_PRESETS).map((d) => d.length)).toEqual([3, 5, 6, 7]);
  });

  it('missing quest days = every day (older saves keep the old behaviour)', () => {
    expect(questDaysOf({})).toEqual(ALL_DAYS);
    expect(questDaysOf({ questDays: [1, 2] })).toEqual(ALL_DAYS);
    expect(questDaysOf({ questDays: THREE })).toEqual(THREE);
    expect(isQuestDay(THREE, '2026-12-05')).toBe(true); // Sat
    expect(isQuestDay(THREE, '2026-12-06')).toBe(false); // Sun
  });

  it('escapes refill each week', () => {
    expect(escapesLeft(undefined, '2026-12-05', 2)).toBe(2);
    expect(escapesLeft({ weekKey: '2026-12-05', used: 1 }, '2026-12-05', 2)).toBe(1);
    expect(escapesLeft({ weekKey: '2026-11-28', used: 2 }, '2026-12-05', 2)).toBe(2);
    expect(escapesLeft({ weekKey: '2026-12-05', used: 3 }, '2026-12-05', 2)).toBe(0);
  });
});

describe('rest days', () => {
  const g0 = { ...initialGame('2026-12-06'), streak: 4, bestStreak: 4, shields: 1 };

  it('a missed rest day is neutral: no miss, no penalty, streak and shields unchanged', () => {
    const r = run(g0, {}, '2026-12-07T08:00:00', { questDays: THREE }); // Sunday finalised
    expect(r.events.filter((e) => e.type === 'miss' || e.type === 'penalty')).toEqual([]);
    expect(r.game.streak).toBe(4);
    expect(r.game.shields).toBe(1);
    expect(r.today.penalty.active).toBe(false);
    expect(r.game.cleanRun?.count).toBe(1);
  });

  it('a missed quest day still opens the Penalty Zone the next day (at 00:00)', () => {
    const g = { ...g0, lastRolloverDay: '2026-12-07' };
    const r = run(g, {}, '2026-12-08T00:00:00', { questDays: THREE }); // Monday missed
    expect(r.today.penalty.active).toBe(true);
    expect(r.today.penalty.reason).toBe('quest');
    expect(r.game.lastMiss).toMatchObject({ day: '2026-12-07', reason: 'quest', streakBefore: 4, shieldUsed: true });
    expect(r.game.cleanRun?.count).toBe(0);
  });
});

describe('escaping the Penalty Zone', () => {
  it('turns the miss into a rest day: streak, run and the streak shield come back', () => {
    const g = { ...initialGame('2026-12-07'), streak: 6, bestStreak: 6, shields: 0, cleanRun: { count: 9 } };
    const r = run(g, {}, '2026-12-08T08:00:00', { questDays: ALL_DAYS });
    expect(r.game.streak).toBe(0); // no shield: the streak broke
    const e = escapeGame(r.game, '2026-12-05', 2)!;
    expect(e.streak).toBe(6);
    expect(e.cleanRun?.count).toBe(9);
    expect(e.escapes).toEqual({ weekKey: '2026-12-05', used: 1 });
    expect(e.lastMiss).toBeUndefined();
    expect(e.lastMissDay).toBeUndefined(); // a later miss is not "back to back"
  });

  it('refunds a streak shield that the miss used', () => {
    const g = { ...initialGame('2026-12-07'), streak: 6, bestStreak: 6, shields: 1 };
    const r = run(g, {}, '2026-12-08T08:00:00', { questDays: ALL_DAYS });
    expect(r.game.shields).toBe(0);
    const e = escapeGame(r.game, '2026-12-05', 1)!;
    expect(e.shields).toBe(1);
    expect(e.streak).toBe(6);
  });

  it('is refused with no shields left', () => {
    const g = { ...initialGame('2026-12-07'), escapes: { weekKey: '2026-12-05', used: 1 } };
    expect(escapeGame(g, '2026-12-05', 1)).toBeNull();
    expect(escapeGame(g, '2026-12-05', 0)).toBeNull();
  });
});

describe('gate unlock', () => {
  it('needs 14 kept days in a row and 1,500 XP', () => {
    const base = initialGame('2026-12-05');
    expect(gatesOpen(base)).toBe(false);
    expect(gatesOpen({ ...base, cleanRun: { count: 14 }, totalXp: 1499 })).toBe(false);
    expect(gatesOpen({ ...base, cleanRun: { count: 13 }, totalXp: 5000 })).toBe(false);
    expect(gatesOpen({ ...base, cleanRun: { count: 14 }, totalXp: 1500 })).toBe(true);
    expect(gateUnlockProgress({ cleanRun: { count: 20 }, totalXp: 900 })).toMatchObject({ days: 14, xp: 900, ready: false });
  });

  it('keeps gates open for hunters who already cleared one or ranked up', () => {
    const old = { ...initialGame('2026-12-05'), gatesUnlocked: undefined };
    expect(gatesOpen({ ...old, counters: { ...old.counters, gates: 2 } })).toBe(true);
    expect(gatesOpen({ ...initialGame('2026-12-05'), rank: 'D' as const })).toBe(true);
    expect(gatesOpen({ ...initialGame('2026-12-05'), counters: { ...old.counters, gates: 2 } })).toBe(false); // new saves: earned only
  });

  it('a rollover that completes the run unlocks the gates for good', () => {
    const g = { ...initialGame('2026-12-07'), totalXp: 1600, cleanRun: { count: 13 } };
    const r = run(g, { '2026-12-07': log('2026-12-07', {}, { claimed: true }) }, '2026-12-08T08:00:00', { questDays: THREE });
    expect(r.events).toContainEqual({ type: 'gatesUnlocked', day: '2026-12-08' });
    expect(r.game.gatesUnlocked).toBe(true);
    // A later miss doesn't seal them again.
    const r2 = run({ ...r.game, lastRolloverDay: '2026-12-09' }, {}, '2026-12-10T08:00:00', { questDays: ALL_DAYS });
    expect(gatesOpen(r2.game)).toBe(true);
  });
});

describe('menu deviation', () => {
  const off = (date: string, extra: Partial<DayLog> = {}) => log(date, { offPlan: true, ...extra }, { claimed: true });
  const four = { '2026-12-05': off('2026-12-05'), '2026-12-06': off('2026-12-06'), '2026-12-07': off('2026-12-07'), '2026-12-08': off('2026-12-08') };

  it('4 off-plan days in a row open the Penalty Zone (a walk)', () => {
    const r = run(initialGame('2026-12-05'), four, '2026-12-09T08:00:00', { menuRule: true });
    expect(r.today.penalty).toMatchObject({ active: true, reason: 'menu', mode: 'walk' });
    expect(r.game.menuRun).toBe(0);
    expect(r.game.lastMiss?.reason).toBe('menu');
  });

  it('3 days do not; a Reward meal day breaks the run', () => {
    const three = { ...four, '2026-12-08': log('2026-12-08', {}, { claimed: true }) };
    expect(run(initialGame('2026-12-05'), three, '2026-12-09T08:00:00', { menuRule: true }).today.penalty.active).toBe(false);
    const reward = { ...four, '2026-12-07': off('2026-12-07', { meals: [{ id: 'm', dishId: 'd', name: 'Treat', foods: [], treat: true, reward: true, plannedAt: 1, eatenAt: 2 }] }) };
    expect(offPlanDay(reward['2026-12-07'])).toBe(false);
    expect(run(initialGame('2026-12-05'), reward, '2026-12-09T08:00:00', { menuRule: true }).today.penalty.active).toBe(false);
  });

  it('is off for pregnancy, postpartum or breastfeeding and food-sensitive flags', () => {
    expect(run(initialGame('2026-12-05'), four, '2026-12-09T08:00:00', { menuRule: false }).today.penalty.active).toBe(false);
    expect(menuRuleOn({ lifeStage: 'none' })).toBe(true);
    expect(menuRuleOn({ lifeStage: 'postpartum' })).toBe(false);
    expect(menuRuleOn({ lifeStage: 'pregnant' })).toBe(false);
    expect(menuRuleOn({ eatingHistory: true })).toBe(false);
    expect(menuRuleOn({ diabetes: true })).toBe(false);
  });

  it('escaping a menu penalty spends a shield and changes nothing else', () => {
    const r = run({ ...initialGame('2026-12-05'), streak: 3 }, four, '2026-12-09T08:00:00', { menuRule: true });
    const e = escapeGame(r.game, '2026-12-05', 2)!;
    expect(e.streak).toBe(r.game.streak);
    expect(e.escapes?.used).toBe(1);
  });
});
