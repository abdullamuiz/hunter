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
