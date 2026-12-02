import { describe, expect, it } from 'vitest';
import { newDayLog, rollover } from './rollover';
import { initialGame } from './initial';
import { initialHabits, finalizeHabit, habitTickXp } from './shadows';
import { countDay, finalizeStreak } from './streak';
import { activatePenalty, canSurvive, penaltyRemainingMs, startPenalty, survivePenalty } from './penalty';
import type { DayLog, GameState } from './types';

const mv = (iso: string) => Date.parse(iso + '+05:00');
const TD = [6, 1, 3];

function day(date: string, patch: Partial<DayLog['dailyQuest']> = {}, ticks: Record<string, boolean> = {}): DayLog {
  const d = newDayLog(date, TD);
  d.dailyQuest = { ...d.dailyQuest, ...patch };
  d.ticks = ticks;
  return d;
}

function run(game: GameState, days: Record<string, DayLog>, iso: string, knee = 0) {
  return rollover({ game, habits: initialHabits(), days, now: mv(iso), trainingDays: TD, kneePain: knee, jointHotSwollen: false });
}

describe('rollover', () => {
  const g0 = { ...initialGame('2026-12-02'), streak: 5, bestStreak: 5, shields: 1 };

  it('03:59 does not roll over; 04:00 does', () => {
    const days = { '2026-12-02': day('2026-12-02') };
    expect(run(g0, days, '2026-12-03T03:59:00').finalized).toEqual([]);
    expect(run(g0, days, '2026-12-03T04:00:00').finalized).toEqual(['2026-12-02']);
  });

  it('a claimed day keeps the streak and opens no penalty', () => {
    const r = run(g0, { '2026-12-02': day('2026-12-02', { claimed: true }) }, '2026-12-03T05:00:00');
    expect(r.game.streak).toBe(5);
    expect(r.today.penalty.active).toBe(false);
  });

  it('a rest pass counts as a kept day', () => {
    const r = run(g0, { '2026-12-02': day('2026-12-02', { excused: true }) }, '2026-12-03T05:00:00');
    expect(r.game.shields).toBe(1);
    expect(r.today.penalty.active).toBe(false);
  });

  it('a miss with a shield freezes the streak, uses the shield, and opens the Penalty Zone', () => {
    const r = run(g0, { '2026-12-02': day('2026-12-02') }, '2026-12-03T05:00:00');
    expect(r.game.streak).toBe(5);
    expect(r.game.shields).toBe(0);
    expect(r.today.penalty.active).toBe(true);
    expect(r.events.some((e) => e.type === 'miss' && e.outcome === 'shield')).toBe(true);
  });

  it('a miss without shields breaks the streak', () => {
    const r = run({ ...g0, shields: 0 }, { '2026-12-02': day('2026-12-02') }, '2026-12-03T05:00:00');
    expect(r.game.streak).toBe(0);
    expect(r.today.penalty.active).toBe(true);
  });

  it('two misses in a row break the streak even with shields', () => {
    const r = run({ ...g0, shields: 2 }, {}, '2026-12-04T05:00:00');
    expect(r.finalized).toEqual(['2026-12-02', '2026-12-03']);
    expect(r.game.streak).toBe(0);
    expect(r.game.shields).toBe(1);
  });

  it('back-to-back across separate rollovers also breaks', () => {
    const r1 = run({ ...g0, shields: 2 }, {}, '2026-12-03T05:00:00');
    const r2 = run(r1.game, {}, '2026-12-04T05:00:00');
    expect(r2.game.streak).toBe(0);
  });

  it('knee pain ≥ 4 turns the penalty into seated mobility', () => {
    const r = run(g0, {}, '2026-12-03T05:00:00', 5);
    expect(r.today.penalty.mode).toBe('mobility');
  });

  it('Monarch: a miss never opens the Penalty Zone', () => {
    const r = run({ ...g0, rank: 'M' }, {}, '2026-12-03T05:00:00');
    expect(r.today.penalty.active).toBe(false);
  });

  it('weekly counters reset on Saturday', () => {
    const g = { ...g0, weeklyXp: { weekKey: '2026-11-28', xp: 900, gates: 2, quests: 4 } };
    const r = run(g, { '2026-12-04': day('2026-12-04', { claimed: true }) }, '2026-12-05T05:00:00');
    expect(r.game.weeklyXp).toEqual({ weekKey: '2026-12-05', xp: 0, gates: 0, quests: 0 });
  });

  it('habit ticks advance shadows during rollover', () => {
    const r = run(g0, { '2026-12-02': day('2026-12-02', { claimed: true }, { zero_roti: true }) }, '2026-12-03T05:00:00');
    expect(r.habits.find((h) => h.id === 'zero_roti')!.streakDays).toBe(1);
    expect(r.habits.find((h) => h.id === 'cutoff')!.streakDays).toBe(0);
  });
});

describe('streak & penalty', () => {
  it('countDay raises best streak', () => {
    expect(countDay({ streak: 9, bestStreak: 9, shields: 0 })).toMatchObject({ streak: 10, bestStreak: 10 });
  });
  it('finalizeStreak records the miss day', () => {
    expect(finalizeStreak({ streak: 3, bestStreak: 3, shields: 1 }, '2026-12-02', false).state.lastMissDay).toBe('2026-12-02');
  });
  it('penalty timer runs 15 minutes and only then can be survived', () => {
    let p = activatePenalty(0, false);
    expect(canSurvive(p, 0)).toBe(false);
    p = startPenalty(p, 1000);
    expect(penaltyRemainingMs(p, 1000 + 60_000)).toBe(14 * 60_000);
    expect(survivePenalty(p, 1000 + 14 * 60_000)).toBeNull();
    const done = survivePenalty(p, 1000 + 15 * 60_000)!;
    expect(done.active).toBe(false);
    expect(done.done).toBe(true);
  });
  it('mobility penalty is 10 minutes', () => {
    const p = startPenalty(activatePenalty(4, false), 0);
    expect(canSurvive(p, 10 * 60_000)).toBe(true);
  });
});

describe('shadows', () => {
  it('rises after 30 consecutive days', () => {
    let h = initialHabits()[0];
    let risen = false;
    for (let i = 0; i < 30; i++) {
      const r = finalizeHabit(h, true, `d${i}`);
      h = r.habit;
      if (r.event?.type === 'risen') risen = true;
    }
    expect(risen).toBe(true);
    expect(h.risen).toBe(true);
  });
  it('a missed day resets an unrisen habit', () => {
    const h = { id: 'cutoff', streakDays: 12, risen: false, missedInRow: 0 };
    expect(finalizeHabit(h, false, 'd').habit.streakDays).toBe(0);
  });
  it('a risen shadow fades after 3 misses in a row', () => {
    let h = { id: 'cutoff', streakDays: 40, risen: true, missedInRow: 0 };
    h = finalizeHabit(h, false, 'a').habit;
    h = finalizeHabit(h, false, 'b').habit;
    expect(h.risen).toBe(true);
    const r = finalizeHabit(h, false, 'c');
    expect(r.habit.risen).toBe(false);
    expect(r.event?.type).toBe('faded');
  });
  it('risen shadows pay +50% when ticked', () => {
    expect(habitTickXp('zero_roti', false)).toBe(20);
    expect(habitTickXp('zero_roti', true)).toBe(30);
  });
});

describe('rollover · penalty marks', () => {
  const g0 = { ...initialGame('2026-12-02'), streak: 5, bestStreak: 5, shields: 0 };

  it('a Penalty Zone left open at 04:00 becomes a mark; the next day opens the Daily Quest again', () => {
    const d = day('2026-12-02');
    d.penalty = activatePenalty(0, false);
    const r = run(g0, { '2026-12-02': d }, '2026-12-03T05:00:00');
    expect(r.game.marks?.count).toBe(1);
    expect(r.events.some((e) => e.type === 'mark')).toBe(true);
  });

  it('a survived Penalty Zone leaves no mark', () => {
    const d = day('2026-12-02', { claimed: true });
    d.penalty = { active: false, done: true, mode: 'walk' };
    const r = run(g0, { '2026-12-02': d }, '2026-12-03T05:00:00');
    expect(r.game.marks?.count ?? 0).toBe(0);
  });

  it('three claimed days redeem a mark and release the sealed gold', () => {
    const g = { ...g0, gold: 10, marks: { count: 1, redemption: 0, sealed: [{ gold: 90, day: '2026-12-02' }] } };
    const days = Object.fromEntries(['2026-12-02', '2026-12-03', '2026-12-04'].map((k) => [k, day(k, { claimed: true })]));
    const r = run(g, days, '2026-12-05T05:00:00');
    expect(r.game.marks?.count).toBe(0);
    expect(r.game.gold).toBe(100);
    expect(r.events.some((e) => e.type === 'redeemed')).toBe(true);
  });
});
