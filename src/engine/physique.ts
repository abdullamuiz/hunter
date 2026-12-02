import type { Rank } from '@/data';
import { JOURNEY_P } from './ranks';

/** Body shape for the hunter figure. Both 0..1. fat = softness/width, muscle = definition/shoulders. */
export interface Build { fat: number; muscle: number }
export type Sex = 'male' | 'female';

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const r1 = (x: number) => Math.round(x * 10) / 10;

export const bmi = (kg: number, heightCm: number) => r1(kg / (heightCm / 100) ** 2);
export const kgForBmi = (b: number, heightCm: number) => r1(b * (heightCm / 100) ** 2);

/** Deurenberg (1991) estimate from BMI, age and sex. A rough guide only; a scan is better. */
export function estBodyFat(b: number, age: number, sex: Sex): number {
  return Math.round(clamp(1.2 * b + 0.23 * age - 10.8 * (sex === 'male' ? 1 : 0) - 5.4, 4, 60));
}

export type BmiBand = 'under' | 'healthy' | 'over' | 'obese';
export const bmiBand = (b: number): BmiBand => (b < 18.5 ? 'under' : b < 25 ? 'healthy' : b < 30 ? 'over' : 'obese');

/** Healthy weight range (BMI 18.5–24.9) and the lean "S-Rank" suggestion (BMI 22 men, 21 women). */
export function healthyTarget(heightCm: number, sex: Sex) {
  const ideal = sex === 'male' ? 22 : 21;
  return { minKg: kgForBmi(18.5, heightCm), maxKg: kgForBmi(24.9, heightCm), idealKg: kgForBmi(ideal, heightCm), idealBmi: ideal };
}

/** Muscle shown at each rank: training is part of every rank, so definition grows as the hunter climbs. */
export const RANK_MUSCLE: Record<Rank, number> = { E: 0.12, D: 0.25, C: 0.4, B: 0.55, A: 0.72, S: 0.88, N: 0.96, M: 1 };

/** Map BMI to the figure's fat value: BMI 37 → 1 (very soft), BMI 19 → 0 (lean), BMI 16.6 → −0.3 (thin frame). */
export const fatFromBmi = (b: number) => (b >= 19 ? clamp((b - 19) / 18) : clamp((b - 19) / 8, -0.3, 0));

export function buildFor(kg: number, heightCm: number, rank: Rank): Build {
  return { fat: fatFromBmi(bmi(kg, heightCm)), muscle: RANK_MUSCLE[rank] };
}

export interface Stage { rank: Rank; kg: number; bmi: number; build: Build }

/** The body at each rank from E (today) to S (goal), using the same journey fractions as rank-ups. */
export function rankStages(p: { heightCm: number; startWeightKg: number; goalWeightKg: number }): Stage[] {
  const order: Rank[] = ['E', 'D', 'C', 'B', 'A', 'S'];
  return order.map((rank) => {
    const f = rank === 'E' ? 0 : JOURNEY_P[rank] ?? 1;
    const kg = r1(p.startWeightKg - f * (p.startWeightKg - p.goalWeightKg));
    return { rank, kg, bmi: bmi(kg, p.heightCm), build: buildFor(kg, p.heightCm, rank) };
  });
}

/** Linear blend between two builds (used to animate transformations). */
export const lerpBuild = (a: Build, b: Build, t: number): Build => ({ fat: a.fat + (b.fat - a.fat) * t, muscle: a.muscle + (b.muscle - a.muscle) * t });
