import { describe, expect, it } from 'vitest';
import { canJoin, canNudge, duelDay, duelFinished, duelResult, inviteCode, isNewWeek, leaderboard, raidBossFor, raidHp, raidState, react, validCode, weeklyDamage, type BoardRow } from './guild';
import { newDayLog } from './rollover';
import { mulberry32 } from './loot';

const mv = (iso: string) => Date.parse(iso + '+05:00');

describe('guild raid', () => {
  it('HP = 300 × members', () => {
    expect(raidHp(5)).toBe(1500);
    expect(raidHp(0)).toBe(300);
  });
  it('damage from a week of logs: DQ 10 · gate 15 · clean fast 5 · water 5 · penalty 5', () => {
    const d1 = newDayLog('2026-12-05', []);
    d1.dailyQuest.claimed = true;
    d1.gatesRewarded = ['g'];
    d1.xpAwarded['hydro:day'] = 0;
    const d2 = newDayLog('2026-12-06', []);
    d2.penalty = { active: false, done: true, mode: 'walk' };
    const old = newDayLog('2026-12-04', []);
    old.dailyQuest.claimed = true; // previous week
    const fast = { startedAt: mv('2026-12-05T20:00:00'), endedAt: mv('2026-12-06T13:00:00'), cupsDuring: 4, stagesAwarded: [], inWindowBonus: true, clean: true };
    expect(weeklyDamage([old, d1, d2], [fast], '2026-12-05')).toBe(10 + 15 + 5 + 5 + 5);
  });
  it('defeat, top 3, ≥ 30 damage for loot, dungeon-break healing', () => {
    const r = raidState(2, { a: 400, b: 180, c: 20 });
    expect(r.defeated).toBe(true);
    expect(r.top3.map(([k]) => k)).toEqual(['a', 'b', 'c']);
    expect(r.eligible).toEqual(['a', 'b']);
    const healed = raidState(2, { a: 590 }, 15);
    expect(healed.hpLeft).toBe(25);
    expect(healed.defeated).toBe(false);
  });
  it('weekly reset and boss rotation', () => {
    expect(isNewWeek('2026-11-28', '2026-12-05')).toBe(true);
    expect(isNewWeek('2026-12-05', '2026-12-05')).toBe(false);
    expect(raidBossFor('2026-01-03').id).toBe('rannamaari');
    expect(raidBossFor('2026-01-10').id).toBe('monsoon_djinn');
    expect(raidBossFor('2026-02-07').id).toBe('rannamaari');
  });
});

describe('leaderboards & duels', () => {
  const rows: BoardRow[] = [
    { uid: 'a', name: 'Ali', rank: 'D', level: 7, xp: 1800, streak: 9, gates: 3, quests: 5, claimedToday: false },
    { uid: 'm', name: 'Muiz', rank: 'E', level: 5, xp: 1800, streak: 12, gates: 2, quests: 6, claimedToday: true },
  ];
  it('sorts by metric with level as tie-break', () => {
    expect(leaderboard(rows, 'xp').map((r) => r.uid)).toEqual(['a', 'm']);
    expect(leaderboard(rows, 'streak').map((r) => r.uid)).toEqual(['m', 'a']);
  });
  it('duel winner gets gold, both get XP, ties both win', () => {
    expect(duelResult('a', 'b', { a: 5, b: 3 })).toMatchObject({ winners: ['a'], tie: false, xpTo: ['a', 'b'] });
    expect(duelResult('a', 'b', { a: 4, b: 4 })).toMatchObject({ winners: ['a', 'b'], tie: true, goldTo: ['a', 'b'] });
  });
  it('duel runs 7 days', () => {
    expect(duelDay('2026-12-05', '2026-12-07')).toBe(3);
    expect(duelFinished('2026-12-05', '2026-12-11')).toBe(false);
    expect(duelFinished('2026-12-05', '2026-12-12')).toBe(true);
  });
});

describe('invites, nudges, reactions', () => {
  it('6-character codes without ambiguous letters', () => {
    const rng = mulberry32(3);
    for (let i = 0; i < 50; i++) {
      const c = inviteCode(rng);
      expect(validCode(c)).toBe(true);
      expect(c).not.toMatch(/[0O1IL]/);
    }
  });
  it('max 12 members, max 2 guilds per user', () => {
    expect(canJoin(11, 1)).toBe(true);
    expect(canJoin(12, 0)).toBe(false);
    expect(canJoin(3, 2)).toBe(false);
  });
  it('nudges only after 20:00, once per day, to unclaimed members', () => {
    expect(canNudge(20 * 60, false, false)).toBe(true);
    expect(canNudge(19 * 60 + 59, false, false)).toBe(false);
    expect(canNudge(21 * 60, true, false)).toBe(false);
    expect(canNudge(21 * 60, false, true)).toBe(false);
  });
  it('one reaction per user per post', () => {
    let r = react({}, 'u', '🔥');
    r = react(r, 'u', '⚔️');
    expect(r).toEqual({ u: '⚔️' });
    expect(react(r, 'u', '⚔️')).toEqual({});
  });
});
