import { describe, expect, it } from 'vitest';
import { goalCalories, maintenance as maint, waistToHeight, weeksToGoal } from './nutrition';
describe('goal-aware numbers', () => {
  it('recomposition eats at maintenance, fat loss below', () => {
    expect(goalCalories('recomp', 86, 160, 35, 'male', 1.4)).toBe(maint(86, 160, 35, 'male', 1.4));
    expect(goalCalories('lose', 86, 160, 35, 'male', 1.4)).toBeLessThan(maint(86, 160, 35, 'male', 1.4));
  });
  it('waist-to-height bands', () => {
    expect(waistToHeight(102.7, 160)).toEqual({ ratio: 0.64, band: 'high' });
    expect(waistToHeight(78, 160).band).toBe('healthy');
  });
  it('weeks to goal: fast and slow pace', () => {
    const [fast, slow] = weeksToGoal(86, 58)!;
    expect(fast).toBeLessThan(slow);
    expect(weeksToGoal(58, 60)).toBeNull();
  });
});
