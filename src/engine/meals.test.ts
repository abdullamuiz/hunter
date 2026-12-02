import { describe, expect, it } from 'vitest';
import { checkDish, countTreats, mealTagsFor, onPlanState, planBlock, purineFlags } from './meals';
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
  it('allows one treat per week', () => {
    expect(planBlock([], true, 1)).toBe('treat_used');
    expect(planBlock([], true, 0)).toBeNull();
    expect(countTreats([{ meals: [meal({ treat: true })] }, {}, { meals: [meal()] }])).toBe(1);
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
