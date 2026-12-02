// Meal Plan: build dishes from the food list, plan them for the day, earn XP for planning, eating and staying on plan.
// Rules follow the high-fullness approach: protein + volume food + exactly one measured fat serving, no snacking between meals.
import { FOODS, type Food, type FoodGroup } from '@/data';
import type { PlannedMeal } from './types';

export const MEAL_XP = { plan: 10, eat: 25, onPlan: 30 } as const;
/** No snacking between meals: at most three meals a day (most days are one or two). */
export const MAX_MEALS_PER_DAY = 3;
/** One planned treat meal per week. */
export const TREATS_PER_WEEK = 1;

const BY_ID = new Map(FOODS.foods.map((f) => [f.id, f]));
export const food = (id: string): Food | undefined => BY_ID.get(id);
export const foodsIn = (group: FoodGroup) => FOODS.foods.filter((f) => f.group === group);

export interface DishCheck { ok: boolean; issues: string[]; counts: Record<FoodGroup, number> }

/** A regular dish needs ≥1 protein, ≥1 volume food and exactly one fat serving. A treat only needs a name. */
export function checkDish(name: string, foodIds: string[], treat = false): DishCheck {
  const counts: Record<FoodGroup, number> = { protein: 0, volume: 0, fat: 0, free: 0 };
  for (const id of new Set(foodIds)) {
    const f = food(id);
    if (f) counts[f.group] += 1;
  }
  const issues: string[] = [];
  if (!name.trim()) issues.push('Give the dish a name.');
  if (!treat) {
    if (counts.protein < 1) issues.push('Add a protein.');
    if (counts.volume < 1) issues.push('Add at least one volume food.');
    if (counts.fat < 1) issues.push('Pick one fat serving.');
    if (counts.fat > 1) issues.push('Only one fat serving per meal.');
  }
  return { ok: issues.length === 0, issues, counts };
}

/** High-purine foods in a dish, flagged only for hunters with a gout history (guardrail G3). */
export function purineFlags(foodIds: string[], gout: boolean): string[] {
  if (!gout) return [];
  return foodIds.map(food).filter((f): f is Food => !!f && f.purine === 'high').map((f) => f.name);
}

/** Meal quick-tags (chicken, fish, shellfish …) the guardrails read, from the foods eaten. */
export function mealTagsFor(foodIds: string[]): string[] {
  return [...new Set(foodIds.map((id) => food(id)?.tag).filter((t): t is string => !!t))];
}

export type PlanBlock = 'full' | 'treat_used' | null;

/** Can another meal go on today's plan? */
export function planBlock(today: PlannedMeal[], treat: boolean, treatsThisWeek: number): PlanBlock {
  if (today.length >= MAX_MEALS_PER_DAY) return 'full';
  if (treat && treatsThisWeek >= TREATS_PER_WEEK) return 'treat_used';
  return null;
}

export type OnPlanState = 'claimed' | 'nothing_eaten' | 'meals_left' | 'ready';

/** "I ate only what I planned": available once at least one meal is eaten and every planned meal is eaten. */
export function onPlanState(meals: PlannedMeal[], claimed: boolean): OnPlanState {
  if (claimed) return 'claimed';
  if (!meals.some((m) => m.eatenAt)) return 'nothing_eaten';
  if (meals.some((m) => !m.eatenAt)) return 'meals_left';
  return 'ready';
}

/** Treat meals planned in the given days (pass the days of the current week, including today). */
export const countTreats = (days: { meals?: PlannedMeal[] }[]) => days.reduce((n, d) => n + (d.meals ?? []).filter((m) => m.treat).length, 0);
