import { describe, expect, it } from 'vitest';
import { checkDish, countTreats, mealTagsFor, onPlanState, planBlock, purineFlags, settleRewardWeek, treatSlot } from './meals';
import type { PlannedMeal } from './types';

const meal = (p: Partial<PlannedMeal> = {}): PlannedMeal => ({ id: 'm1', dishId: 'd1', name: 'Bowl', foods: [], plannedAt: 0, ...p });

describe('checkDish', () => {
  it('accepts protein + volume + exactly one fat', () => {
    expect(checkDish('Chicken bowl', ['chicken_breast', 'potato', 'broccoli', 'olive_oil', 'spices']).ok).toBe(true);
  });
  it('lists every missing group', () => {
    const r = checkDish('', ['spices']);
    expect(r.ok).toBe(false);
    expect(r.issues).toEqual(['Give the dish a name.', 'Add a protein.', 'Add at least one volume food.', 'Pick one fat serving.']);
  });
  it('allows only one fat serving', () => {
    expect(checkDish('Bowl', ['chicken_breast', 'potato', 'olive_oil', 'avocado_half']).issues).toEqual(['Only one fat serving per meal.']);
  });
  it('a treat only needs a name', () => {
    expect(checkDish('Sushi night', [], true).ok).toBe(true);
  });
  it('ignores unknown ids and duplicates', () => {
    expect(checkDish('Bowl', ['chicken_breast', 'chicken_breast', 'nope', 'potato', 'olive_oil']).counts.protein).toBe(1);
  });
});

describe('guardrail helpers', () => {
  it('flags high-purine foods only with a gout history', () => {
    expect(purineFlags(['shrimp', 'chicken_breast', 'bone_broth'], true)).toEqual(['Shrimp / prawns', 'Bone broth (before the meal)']);
    expect(purineFlags(['shrimp'], false)).toEqual([]);
  });
  it('turns foods into meal tags for the purine guardrail', () => {
    expect(mealTagsFor(['shrimp', 'tuna', 'reef_fish', 'whole_eggs_2', 'potato'])).toEqual(['shellfish', 'fish', 'eggs']);
  });
});

describe('planning limits', () => {
  it('caps meals per day (no snacking between meals)', () => {
    expect(planBlock([meal(), meal(), meal()], false, 0)).toBe('full');
    expect(planBlock([meal()], false, 0)).toBeNull();
  });
  it('allows two flexible meals a week (19 of 21), then a Reward Meal token', () => {
    expect(planBlock([], true, 1)).toBeNull();
    expect(planBlock([], true, 2)).toBe('treat_used');
    expect(planBlock([], true, 2, 1)).toBeNull();
    expect(treatSlot(1)).toBe('flex');
    expect(treatSlot(2)).toBe('reward');
    expect(countTreats([{ meals: [meal({ treat: true }), meal({ treat: true, reward: true })] }, {}, { meals: [meal()] }])).toBe(1);
  });

  it('one measured carb at most', () => {
    expect(checkDish('Plate', ['tandoori_chicken', 'sabzi', 'oil_1tsp', 'basmati_150g']).ok).toBe(true);
    expect(checkDish('Plate', ['tandoori_chicken', 'sabzi', 'oil_1tsp', 'basmati_150g', 'roti_1']).issues).toContain('One measured carb serving at most.');
  });
});

describe('on-plan claim', () => {
  it('needs at least one meal eaten and none left', () => {
    expect(onPlanState([], false)).toBe('nothing_eaten');
    expect(onPlanState([meal({ eatenAt: 1 }), meal({ id: 'm2' })], false)).toBe('meals_left');
    expect(onPlanState([meal({ eatenAt: 1 })], false)).toBe('ready');
    expect(onPlanState([meal({ eatenAt: 1 })], true)).toBe('claimed');
  });
});

describe('reward meals', () => {
  // Week starts Saturday: 2026-11-28 (Sat) … 2026-12-04 (Fri); today is Sat 2026-12-05.
  const days = (n: number) => Array.from({ length: 7 }, (_, i) => ({ date: `2026-11-${String(28 + i).padStart(2, '0')}`.replace('2026-11-31', '2026-12-01').replace('2026-11-32', '2026-12-02').replace('2026-11-33', '2026-12-03').replace('2026-11-34', '2026-12-04'), onPlan: i < n }));
  it('5 on-plan days last week earn a token, once', () => {
    const r = settleRewardWeek('2026-12-05', days(5), undefined, 0)!;
    expect(r.earned).toBe(true);
    expect(r.tokens).toBe(1);
    expect(settleRewardWeek('2026-12-05', days(5), r.week, 1)).toBeNull();
  });
  it('4 days earn nothing; tokens cap at 2', () => {
    expect(settleRewardWeek('2026-12-05', days(4), undefined, 0)!.earned).toBe(false);
    expect(settleRewardWeek('2026-12-05', days(7), undefined, 2)!.tokens).toBe(2);
  });
});
