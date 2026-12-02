import { beforeEach, describe, expect, it } from 'vitest';
import { useHunter } from '@/store/useHunter';
import { freshStore, onboarding } from './helpers';

const S = () => useHunter.getState();
const bowl = { name: 'CPB bowl', foods: ['chicken_breast', 'potato', 'broccoli', 'olive_oil'] };

describe('meal plan store flow', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T09:00:00');
    await S().completeOnboarding(onboarding);
  });

  it('rejects a dish that breaks the bowl rule', async () => {
    expect(await S().saveDish({ name: 'Oil only', foods: ['olive_oil'] })).toBe(false);
    expect(S().kv.dishes ?? []).toHaveLength(0);
  });

  it('plan +XP, eat +XP, on-plan claim, then undo reverses it all', async () => {
    expect(await S().saveDish(bowl)).toBe(true);
    const dish = S().kv.dishes![0];
    const xp0 = S().game.totalXp;
    await S().planMeal(dish.id);
    const xp1 = S().game.totalXp;
    expect(xp1).toBeGreaterThan(xp0);
    const meal = S().today.meals![0];
    await S().eatMeal(meal.id);
    const xp2 = S().game.totalXp;
    expect(xp2 - xp1).toBeGreaterThan(xp1 - xp0);
    expect(S().kv.dishes![0].eatenCount).toBe(1);
    const nd = S().game.counters.nutritionDays;
    await S().claimOnPlan();
    expect(S().today.onPlan).toBe(true);
    expect(S().game.counters.nutritionDays).toBe(nd + 1);
    await S().claimOnPlan(); // idempotent
    expect(S().game.counters.nutritionDays).toBe(nd + 1);
    await S().undoEat(meal.id);
    expect(S().today.onPlan).toBe(false);
    expect(S().game.counters.nutritionDays).toBe(nd);
    expect(S().game.totalXp).toBe(xp1);
    expect(S().kv.dishes![0].eatenCount).toBe(0);
    await S().unplanMeal(meal.id);
    expect(S().game.totalXp).toBe(xp0);
    expect(S().today.meals).toHaveLength(0);
  });

  it('caps at three meals and one treat per week', async () => {
    await S().saveDish(bowl);
    await S().saveDish({ name: 'Pizza night', foods: [], treat: true });
    const [d, t] = S().kv.dishes!;
    await S().planMeal(t.id);
    await S().planMeal(t.id);
    expect(S().today.meals).toHaveLength(1);
    await S().planMeal(d.id);
    await S().planMeal(d.id);
    await S().planMeal(d.id);
    expect(S().today.meals).toHaveLength(3);
  });

  it('meals persist across reload', async () => {
    await S().saveDish(bowl);
    await S().planMeal(S().kv.dishes![0].id);
    await S().reload();
    expect(S().kv.dishes).toHaveLength(1);
    expect(S().today.meals).toHaveLength(1);
  });
});
