// G7: Mifflin-St Jeor, −500 kcal, floor 1,500; protein ~1.6–1.9 g/kg of goal weight, protein first.
export function bmr(kg: number, cm: number, age: number, sex: 'male' | 'female'): number {
  return 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);
}

export function tdee(kg: number, cm: number, age: number, sex: 'male' | 'female', activity = 1.4): number {
  return bmr(kg, cm, age, sex) * activity;
}

export const CALORIE_FLOOR = 1500;

export function calorieTarget(kg: number, cm: number, age: number, sex: 'male' | 'female', activity = 1.4): number {
  return Math.max(CALORIE_FLOOR, Math.round((tdee(kg, cm, age, sex, activity) - 500) / 10) * 10);
}

/** Maintenance (for G1 days). */
export const maintenance = (kg: number, cm: number, age: number, sex: 'male' | 'female', activity = 1.4) =>
  Math.round(tdee(kg, cm, age, sex, activity) / 10) * 10;

const round5 = (x: number) => Math.round(x / 5) * 5;

export function proteinRange(goalKg: number): [number, number] {
  return [round5(1.6 * goalKg), round5(1.9 * goalKg)];
}

/** Daily calories for the chosen goal: fat loss = maintenance − 500 (floor 1,500); recomposition = maintenance. */
export function goalCalories(goal: 'lose' | 'recomp', kg: number, cm: number, age: number, sex: 'male' | 'female', activity = 1.4): number {
  return goal === 'recomp' ? maintenance(kg, cm, age, sex, activity) : calorieTarget(kg, cm, age, sex, activity);
}

/** Waist-to-height ratio and its risk band (< 0.5 healthy, 0.5–0.6 raised, ≥ 0.6 high). */
export function waistToHeight(waistCm: number, heightCm: number): { ratio: number; band: 'healthy' | 'raised' | 'high' } {
  const ratio = Math.round((waistCm / heightCm) * 100) / 100;
  return { ratio, band: ratio < 0.5 ? 'healthy' : ratio < 0.6 ? 'raised' : 'high' };
}

/** Weeks to reach the goal at 0.5 % (slow) and 0.9 % (fast) of body weight per week. */
export function weeksToGoal(startKg: number, goalKg: number): [number, number] | null {
  if (!(goalKg < startKg)) return null;
  const weeks = (pct: number) => { let kg = startKg, n = 0; while (kg > goalKg && n < 520) { kg -= kg * pct; n++; } return n; };
  return [weeks(0.009), weeks(0.005)];
}
