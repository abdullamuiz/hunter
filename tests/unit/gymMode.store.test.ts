import { beforeEach, describe, expect, it } from 'vitest';
import { useHunter } from '@/store/useHunter';
import { dqItems, questWhere } from '@/store/selectors';
import type { Baseline } from '@/engine/baseline';
import { freshStore, onboarding } from './helpers';

const S = () => useHunter.getState();
const routine = { push: ['chest_press'], legs: ['leg_press'], core: ['pallof'] };

describe('gym mode (store)', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T09:00:00');
    await S().completeOnboarding({ ...onboarding, training: { mode: 'gym', routine } });
  });

  it('onboarding saves the routine and the Daily Quest uses the gym set', () => {
    expect(S().profile.training).toEqual({ mode: 'gym', routine });
    expect(questWhere(S().snapshot())).toBe('gym');
    expect(dqItems(S().snapshot()).map((i) => i.label)[0]).toBe('Upper body: Chest press machine');
  });

  it('a home day: same-unit counts carry, the core seconds restart; claim works', async () => {
    await S().addCounter('push', 12);
    await S().addCounter('core', 20);
    await S().setQuestWhere('home');
    expect(questWhere(S().snapshot())).toBe('home');
    expect(S().today.dailyQuest.push).toBe(12);
    expect(S().today.dailyQuest.core).toBe(0); // reps → seconds
    await S().addCounter('push', 18); await S().addCounter('core', 180); await S().addCounter('legs', 40); await S().addCounter('walk', 3);
    expect(await S().claimDailyQuest()).toBe(true);
    await S().setQuestWhere('gym');
    expect(S().today.dailyQuest.where).toBe('home'); // locked after the claim
  });

  it('switching back to home in Settings brings the home set back', async () => {
    await S().updateProfile({ training: { mode: 'home', routine } });
    expect(dqItems(S().snapshot())[0].label).toBe('Incline push-ups');
  });

  it('Rank Check: not before 12 weeks; then it raises steps and moves the next check, with no XP', async () => {
    const b: Baseline = { mode: 'gym', rounds: 9, extraReps: 0, picks: [{ id: 'chest_press', reps: 10, loadKg: 35 }, { id: 'leg_press', reps: 12, loadKg: 90 }, { id: 'pallof', reps: 10, loadKg: 7 }] };
    await S().takeRankCheck(b);
    expect(S().game.rankCheck).toBeUndefined();
    useHunter.setState({ game: { ...S().game, programStartDate: '2026-09-01' } });
    const xp = S().game.totalXp;
    await S().takeRankCheck(b);
    expect(S().game.rankCheck!.history).toHaveLength(1);
    expect(S().game.rankCheck!.nextDay).toBe('2027-02-27');
    expect(S().game.totalXp).toBe(xp);
    expect(S().overlays.some((o) => o.kind === 'message' && o.title === 'RANK CHECK')).toBe(true);
  });

  it('Keep training pushes the offer 12 weeks on', async () => {
    useHunter.setState({ game: { ...S().game, programStartDate: '2026-09-01' } });
    await S().continueTraining();
    expect(S().game.rankCheck).toMatchObject({ nextDay: '2027-02-27', history: [] });
  });
});
