import { beforeEach, describe, expect, it } from 'vitest';
import { useHunter } from '@/store/useHunter';
import { advance, fillDailyQuest, freshStore, onboarding, setTime } from './helpers';
import { mults } from '@/store/selectors';

const S = () => useHunter.getState();
const mark = (count: number, sealed = 0) =>
  useHunter.setState((st) => ({ game: { ...st.game, marks: { count, redemption: 0, sealed: sealed ? [{ gold: sealed, day: st.today.date }] : [] } } }));

describe('penalty marks (store)', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T09:00:00');
    await S().completeOnboarding(onboarding);
  });

  it('a pending mark halves XP and seals new gold', async () => {
    mark(1);
    expect(mults(S().snapshot()).xp).toBe(0.5);
    const gold = S().game.gold;
    await fillDailyQuest();
    expect(await S().claimDailyQuest()).toBe(true);
    expect(S().game.gold).toBe(gold);
    expect(S().game.marks!.sealed.reduce((n, x) => n + x.gold, 0)).toBeGreaterThan(0);
  });

  it('surviving the optional Penalty Quest clears the mark and releases sealed gold', async () => {
    mark(1, 120);
    const gold = S().game.gold;
    await S().startMarkQuest();
    expect(S().today.markQuest?.startedAt).toBeDefined();
    expect(await S().surviveMarkQuest()).toBe(false);
    advance(15 * 60_000);
    expect(await S().surviveMarkQuest()).toBe(true);
    expect(S().game.marks!.count).toBe(0);
    expect(S().game.gold).toBe(gold + 120);
    expect(S().overlays.some((o) => o.kind === 'message' && o.title === 'SEAL BROKEN')).toBe(true);
    expect(mults(S().snapshot()).xp).toBe(1);
  });

  it('extra effort (150 % on every item) clears one mark at claim, once a day', async () => {
    mark(2);
    await fillDailyQuest();
    await S().addCounter('push', 15);
    await S().addCounter('core', 90);
    await S().addCounter('legs', 20);
    await S().addCounter('walk', 1.5);
    await S().claimDailyQuest();
    expect(S().game.marks!.count).toBe(1);
  });

  it('three marks close the shop', async () => {
    mark(3);
    useHunter.setState((st) => ({ game: { ...st.game, gold: 5000 } }));
    const r = await S().buy('streak_shield');
    expect(r.ok).toBe(false);
  });

  it('an unsurvived Penalty Zone becomes a mark at the next reset', async () => {
    setTime('2026-12-06T05:00:00');
    await S().runRollover();
    expect(S().today.penalty.active).toBe(true);
    setTime('2026-12-07T05:00:00');
    await S().runRollover();
    expect(S().game.marks?.count).toBe(1);
    expect(S().overlays.some((o) => o.kind === 'message' && o.title === 'PENALTY MARK')).toBe(true);
  });
});
