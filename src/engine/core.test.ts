import { describe, expect, it } from 'vitest';
import { applyXp, removeXp, xpToNext } from './xp';
import { mulberry32, pickWeighted, rollLoot } from './loot';
import { activeBuffs, gateXpMult, goldMult, xpMult } from './buffs';
import {
  addToCounter, applySubstitutions, baseItems, claimRewards, claimState, dqSetRank, emptyProgress, hiddenQuestTriggered,
  isClaimable, NO_FLAGS, overallPct, questItems,
} from './dailyQuest';

const xs = { level: 1, xp: 0, totalXp: 0, statPoints: 0 };

describe('xp', () => {
  it('xpToNext follows 400 + 100 × level', () => {
    expect(xpToNext(1)).toBe(500);
    expect(xpToNext(10)).toBe(1400);
  });
  it('levels up and grants 2 stat points per level', () => {
    const r = applyXp(xs, 520);
    expect(r.state.level).toBe(2);
    expect(r.state.xp).toBe(20);
    expect(r.state.statPoints).toBe(2);
    expect(r.levelsGained).toBe(1);
  });
  it('can gain several levels at once', () => {
    const r = applyXp(xs, 500 + 600 + 10);
    expect(r.state.level).toBe(3);
    expect(r.state.statPoints).toBe(4);
  });
  it('applies the multiplier and caps it at ×1.3', () => {
    expect(applyXp(xs, 100, 1.1).gained).toBe(110);
    expect(applyXp(xs, 100, 2).gained).toBe(130);
  });
  it('reverses a gain on untick without going negative', () => {
    const s = applyXp(xs, 30).state;
    expect(removeXp(s, 20).xp).toBe(10);
    expect(removeXp(s, 50).xp).toBe(0);
  });
});

describe('loot', () => {
  it('seeded rng is deterministic', () => {
    const a = mulberry32(42), b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it('weighted table hits each bucket in proportion', () => {
    const rng = mulberry32(7);
    const counts: Record<string, number> = {};
    for (let i = 0; i < 10000; i++) {
      const e = pickWeighted(rng);
      const k = e.type === 'item' ? e.id : e.type;
      counts[k] = (counts[k] ?? 0) + 1;
    }
    expect(counts.gold / 10000).toBeGreaterThan(0.67);
    expect(counts.gold / 10000).toBeLessThan(0.73);
    expect(counts.rest_pass / 10000).toBeGreaterThan(0.13);
    expect(counts.shield / 10000).toBeLessThan(0.07);
  });
  it('gold drops are within 50–200', () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 500; i++) {
      for (const d of rollLoot(rng)) {
        if (d.type !== 'gold') continue;
        expect(d.amount).toBeGreaterThanOrEqual(50);
        expect(d.amount).toBeLessThanOrEqual(200);
      }
    }
  });
  it('about 4% of boxes contain an instance key', () => {
    const rng = mulberry32(99);
    let keys = 0;
    for (let i = 0; i < 5000; i++) if (rollLoot(rng).some((d) => d.type === 'item' && d.id === 'instant_key')) keys++;
    expect(keys / 5000).toBeGreaterThan(0.03);
    expect(keys / 5000).toBeLessThan(0.05);
  });
});

describe('buffs', () => {
  const base = { hydrated: false, streak: 0, rank: 'E' as const, penaltyActive: false, fastHours: 0 };
  it('HYDRATED gives +10% XP', () => expect(xpMult({ ...base, hydrated: true })).toBe(1.1));
  it('rank reward: C ×1.10, B+ ×1.15, stacks with hydrated under the cap', () => {
    expect(gateXpMult({ ...base, rank: 'C' })).toBe(1.1);
    expect(gateXpMult({ ...base, rank: 'S' })).toBe(1.15);
    expect(gateXpMult({ ...base, rank: 'B', hydrated: true })).toBeCloseTo(1.265);
  });
  it('ON FIRE from a 7-day streak', () => {
    expect(goldMult({ ...base, streak: 7 })).toBe(1.05);
    expect(goldMult({ ...base, streak: 6 })).toBe(1);
  });
  it('lists active buffs including the penalty debuff and stealth', () => {
    const ids = activeBuffs({ ...base, penaltyActive: true, fastHours: 13, hydrated: true }).map((b) => b.id);
    expect(ids).toEqual(['hydrated', 'stealth', 'penalty']);
  });
});

describe('daily quest', () => {
  it('N and M use the S set', () => {
    expect(dqSetRank('N')).toBe('S');
    expect(dqSetRank('M')).toBe('S');
    expect(dqSetRank('C')).toBe('C');
  });
  it('E set is 30 push / 180 s / 40 / 3 km', () => {
    expect(baseItems('E').map((i) => i.target)).toEqual([30, 180, 40, 3]);
  });
  it('knee pain ≥ 4 swaps legs for glute bridges with the same target', () => {
    const items = applySubstitutions(baseItems('E'), { ...NO_FLAGS, kneePain: 4 });
    expect(items[2].label).toBe('Glute bridges');
    expect(items[2].target).toBe(40);
    expect(items[2].substituted).toBe(true);
  });
  it('joint flag swaps legs even without a pain score', () => {
    expect(questItems('D', { ...NO_FLAGS, jointHotSwollen: true })[2].label).toBe('Glute bridges');
  });
  it('thigh tingling > 2 turns sit-ups into plank seconds', () => {
    const it = questItems('B', { ...NO_FLAGS, thighTingling14Max: 3 })[1];
    expect(it.unit).toBe('sec');
    expect(it.target).toBe(300);
  });
  it('running locked → run items become brisk walk', () => {
    expect(questItems('A', NO_FLAGS)[3].label).toBe('Brisk walk');
    expect(questItems('A', { ...NO_FLAGS, runningLocked: false })[3].label).toBe('Run');
  });
  it('counters add and never go negative', () => {
    let p = addToCounter(emptyProgress(), 'walk', 0.5);
    p = addToCounter(p, 'walk', 1);
    expect(p.walk).toBe(1.5);
    expect(addToCounter(p, 'push', -5).push).toBe(0);
  });
  it('claimable only when all four reach 100%', () => {
    const items = questItems('E', NO_FLAGS);
    const p = { ...emptyProgress(), push: 30, core: 180, legs: 40, walk: 2.5 };
    expect(isClaimable(p, items, false)).toBe(false);
    expect(overallPct(p, items)).toBeCloseTo((1 + 1 + 1 + 2.5 / 3) / 4);
    expect(isClaimable({ ...p, walk: 3 }, items, false)).toBe(true);
  });
  it('penalty locks the claim', () => {
    const items = questItems('E', NO_FLAGS);
    const p = { ...emptyProgress(), push: 30, core: 180, legs: 40, walk: 3 };
    expect(claimState(p, items, true)).toBe('locked');
    expect(claimState({ ...p, claimed: true }, items, true)).toBe('claimed');
    expect(claimState({ ...emptyProgress(), excused: true }, items, false)).toBe('excused');
  });
  it('claim rewards: shield, or +30 gold when shields are full', () => {
    expect(claimRewards(1)).toMatchObject({ xp: 60, gold: 40, statPoints: 3, shield: 1, recoveryGold: 0 });
    expect(claimRewards(2)).toMatchObject({ shield: 0, recoveryGold: 30 });
  });
  it('hidden quest needs C-Rank, 200% on all four, once per week, knee < 3', () => {
    const items = questItems('C', NO_FLAGS);
    const p = { ...emptyProgress(), push: 100, core: 600, legs: 160, walk: 12 };
    expect(hiddenQuestTriggered(p, items, 'C', 0, 'w1')).toBe(true);
    expect(hiddenQuestTriggered(p, items, 'D', 0, 'w1')).toBe(false);
    expect(hiddenQuestTriggered(p, items, 'C', 3, 'w1')).toBe(false);
    expect(hiddenQuestTriggered(p, items, 'C', 0, 'w1', 'w1')).toBe(false);
    expect(hiddenQuestTriggered({ ...p, walk: 11.9 }, items, 'C', 0, 'w1')).toBe(false);
  });
});
