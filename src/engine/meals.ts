// Meal Plan: build dishes from the food list, plan them for the day, earn XP for planning, eating and staying on plan.
// Rules follow the high-fullness approach: protein + volume food + exactly one measured fat serving, no snacking between meals.
// Desi framework: repeat a few go-to meals, ~19 of 21 weekly meals on plan, 2 flexible (family dinner, takeaway, dessert).
import { FOODS, type Food, type FoodGroup } from '@/data';
import { addDays, weekKeyOfDay } from './time';
import type { PlannedMeal } from './types';

export const MEAL_XP = { plan: 10, eat: 25, onPlan: 30, reward: 40 } as const;
/** No snacking between meals: at most three meals a day (most days are one or two). */
export const MAX_MEALS_PER_DAY = 3;
/** "19 of 21": two flexible (treat) meals a week are always part of the plan. */
export const TREATS_PER_WEEK = 2;
/** A week (Sat–Fri) with this many on-plan days earns a Reward Meal token. */
export const REWARD_DAYS = 5;
/** Reward Meal tokens bank up to this many. */
export const MAX_REWARD_TOKENS = 2;

const BY_ID = new Map(FOODS.foods.map((f) => [f.id, f]));
export const food = (id: string): Food | undefined => BY_ID.get(id);
export const foodsIn = (group: FoodGroup) => FOODS.foods.filter((f) => f.group === group);

export interface DishCheck { ok: boolean; issues: string[]; counts: Record<FoodGroup, number> }

/** A regular dish needs ≥1 protein, ≥1 volume food and exactly one fat serving. A treat only needs a name. */
export function checkDish(name: string, foodIds: string[], treat = false): DishCheck {
  const counts: Record<FoodGroup, number> = { protein: 0, volume: 0, fat: 0, carb: 0, free: 0 };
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
    if (counts.carb > 1) issues.push('One measured carb serving at most.');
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
/** How a treat dish goes on the plan: a weekly flexible meal, or a banked Reward Meal token. */
export type TreatSlot = 'flex' | 'reward';

/** Can another meal go on today's plan? Flexible meals are used first, then Reward Meal tokens. */
export function planBlock(today: PlannedMeal[], treat: boolean, treatsThisWeek: number, tokens = 0): PlanBlock {
  if (today.length >= MAX_MEALS_PER_DAY) return 'full';
  if (treat && treatsThisWeek >= TREATS_PER_WEEK && tokens < 1) return 'treat_used';
  return null;
}

export const treatSlot = (treatsThisWeek: number): TreatSlot => (treatsThisWeek < TREATS_PER_WEEK ? 'flex' : 'reward');

export type OnPlanState = 'claimed' | 'nothing_eaten' | 'meals_left' | 'ready';

/** "I ate only what I planned": available once at least one meal is eaten and every planned meal is eaten. */
export function onPlanState(meals: PlannedMeal[], claimed: boolean): OnPlanState {
  if (claimed) return 'claimed';
  if (!meals.some((m) => m.eatenAt)) return 'nothing_eaten';
  if (meals.some((m) => !m.eatenAt)) return 'meals_left';
  return 'ready';
}

/** Flexible (non-reward) treat meals planned in the given days (pass the current week, including today). */
export const countTreats = (days: { meals?: PlannedMeal[] }[]) => days.reduce((n, d) => n + (d.meals ?? []).filter((m) => m.treat && !m.reward).length, 0);

/**
 * Weekly Reward Meal check. Looks at last week (Sat–Fri) once: ≥ REWARD_DAYS on-plan days → +1 token (max MAX_REWARD_TOKENS).
 * Returns the new token count and the week key now settled, or null when there is nothing to settle.
 */
export function settleRewardWeek(today: string, days: { date: string; onPlan?: boolean }[], checkedWeek: string | undefined, tokens: number) {
  const lastWeek = weekKeyOfDay(addDays(today, -7));
  if (checkedWeek && checkedWeek >= lastWeek) return null;
  const onPlanDays = days.filter((d) => d.onPlan && weekKeyOfDay(d.date) === lastWeek).length;
  const earned = onPlanDays >= REWARD_DAYS && tokens < MAX_REWARD_TOKENS;
  return { week: lastWeek, onPlanDays, earned, tokens: earned ? tokens + 1 : tokens };
}
