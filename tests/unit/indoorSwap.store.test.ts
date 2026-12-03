import { beforeEach, describe, expect, it } from 'vitest';
import { useHunter } from '@/store/useHunter';
import { dqItems } from '@/store/selectors';
import { freshStore, onboarding } from './helpers';

const S = () => useHunter.getState();

describe('indoor swap (store)', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T09:00:00');
    await S().completeOnboarding(onboarding);
  });

  it('swap the walk for cardio minutes, finish indoors, claim the full Daily Quest', async () => {
    await S().addCounter('walk', 1);
    await S().swapWalk([]);
    const walk = dqItems(S().snapshot()).find((i) => i.key === 'walk')!;
    expect(walk).toMatchObject({ unit: 'min', target: 23 }); // 2 km left ≈ 23 min
    expect(S().today.dailyQuest.walk).toBe(0);
    const km = S().game.counters.km;
    await S().addCounter('push', 30);
    await S().addCounter('core', 180);
    await S().addCounter('legs', 40);
    await S().addCounter('walk', 23);
    expect(S().game.counters.km).toBe(km); // minutes never count as km
    expect(await S().claimDailyQuest()).toBe(true);
    expect(S().today.dailyQuest.substitutions.some((x) => x.startsWith('walk: Indoor cardio'))).toBe(true);
  });

  it('more reps: picked moves need more, cardio is shorter; going back restores the km walked', async () => {
    await S().addCounter('walk', 0.5);
    await S().swapWalk(['legs']);
    const items = dqItems(S().snapshot());
    expect(items.find((i) => i.key === 'legs')!.target).toBe(60);
    expect(items.find((i) => i.key === 'walk')!.target).toBeLessThan(29);
    await S().addCounter('walk', 5);
    await S().swapWalk(null);
    expect(S().today.dailyQuest.walk).toBe(0.5);
    expect(dqItems(S().snapshot()).find((i) => i.key === 'walk')!.unit).toBe('km');
  });

  it('no swapping after the claim', async () => {
    await S().addCounter('push', 30); await S().addCounter('core', 180); await S().addCounter('legs', 40); await S().addCounter('walk', 3);
    await S().claimDailyQuest();
    await S().swapWalk([]);
    expect(S().today.dailyQuest.walkSwap).toBeUndefined();
  });
});
