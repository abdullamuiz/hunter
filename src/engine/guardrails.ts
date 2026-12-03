// Health guardrails G1–G9 (docs/HEALTH_GUARDRAILS.md). They override every game rule and read each user's own flags.
import { addDays, hhmmToMin } from './time';
import type { HealthFlags } from './types';
import { fastCapHours, flagReminders } from './healthFlags';

export type GuardLevel = 'info' | 'warn' | 'stop';
export interface Guardrail { id: string; level: GuardLevel; message: string; action?: string }

export const DISCLAIMER =
  'Hunter Protocol is a personal tracking tool, not medical advice. If you have joint swelling, chest pain, dizziness, or worsening numbness, stop and see a doctor.';

export const RATE_BAND = { min: 0.5, max: 0.9 };
export const FAST_LOSS_KG_WEEK = 1.2;
export const HIGH_PURINE = ['red meat', 'organ meat', 'shellfish'];
export const MEAL_TAGS = ['chicken', 'eggs', 'fish', 'red meat', 'organ meat', 'shellfish', 'sugary drink'];

/** G1: loss > 1.2 kg/week for two consecutive weeks. */
export function fastLossActive(avgNow: number | null, avgPrev: number | null, avgPrev2: number | null): boolean {
  if (avgNow === null || avgPrev === null || avgPrev2 === null) return false;
  return avgPrev - avgNow > FAST_LOSS_KG_WEEK && avgPrev2 - avgPrev > FAST_LOSS_KG_WEEK;
}

/** Weight at which running can open (G6): Muiz's 80 kg, i.e. ~21.5% of the journey. */
export function runningWeightKg(startKg: number, goalKg: number): number {
  return Math.round((startKg - 0.215 * (startKg - goalKg)) * 10) / 10;
}

/** G6: running locked until avg ≤ running weight AND knee pain ≤ 1 for 14 days AND Phase ≥ 2. */
export function runningUnlocked(avg7: number | null, startKg: number, goalKg: number, kneeMax14: number, phase: number): boolean {
  return avg7 !== null && avg7 <= runningWeightKg(startKg, goalKg) && kneeMax14 <= 1 && phase >= 2;
}

/** G5: tingling rising three days in a row (chronological values). */
export function tinglingRising(last3: number[]): boolean {
  return last3.length >= 3 && last3[0] < last3[1] && last3[1] < last3[2];
}

/** G8: lights out between 01:00 and 04:00. */
export const lateLightsOut = (hhmm?: string) => !!hhmm && hhmmToMin(hhmm) >= 60 && hhmmToMin(hhmm) < 240;

export interface GuardInput {
  flags: HealthFlags;
  avgNow: number | null; avgPrev: number | null; avgPrev2: number | null;
  cups: number; cupTarget: number; nowLocalMin: number;
  mealTagsLast7: string[][]; todayMealTags: string[];
  kneePain: number; jointLockActive: boolean;
  tinglingLast3: number[];
  lightsOutLast3: (string | undefined)[];
  supplements: string[];
  fastHours: number;
}

export function evaluateGuardrails(i: GuardInput): Guardrail[] {
  const out: Guardrail[] = [];
  if (fastLossActive(i.avgNow, i.avgPrev, i.avgPrev2))
    out.push({ id: 'G1', level: 'warn', message: 'Losing too fast raises uric acid. Eat at maintenance today, +2 cups water.', action: 'Eat a full protein meal today' });
  if (i.nowLocalMin >= 17 * 60 && i.cups < i.cupTarget / 2)
    out.push({ id: 'G2', level: 'info', message: 'Uric acid clears with water. Drink 2 cups now.' });
  if (i.flags.gout) {
    const purineDays = i.mealTagsLast7.filter((d) => d.some((t) => HIGH_PURINE.includes(t))).length;
    if (purineDays >= 3) out.push({ id: 'G3', level: 'warn', message: 'High-purine foods on 3+ days this week. Favour chicken, eggs and vegetables.' });
    if (i.todayMealTags.includes('sugary drink')) out.push({ id: 'G3', level: 'info', message: 'Sugary drinks (fructose) raise uric acid. Water or black tea instead.' });
  }
  if (i.jointLockActive)
    out.push({ id: 'G4', level: 'stop', message: 'If a joint is hot, swollen and very painful, see a doctor. Squats, lunges, jumps and runs are locked for 3 days.', action: 'Upper body + seated mobility only' });
  else if (i.kneePain >= 4)
    out.push({ id: 'G4', level: 'warn', message: 'Knee pain ≥ 4: leg exercises regress one step and running is off. Pain must stay ≤ 2/10 during any exercise.' });
  if ((i.flags.nerve || i.tinglingLast3.some((t) => t > 0)) && tinglingRising(i.tinglingLast3))
    out.push({ id: 'G5', level: 'warn', message: 'Loosen waistband/belt, avoid long periods of deep hip flexion, break up sitting.' });
  const cap = fastCapHours(i.flags);
  if (cap && i.fastHours >= cap && i.fastHours < 24) out.push({ id: 'G7', level: 'stop', message: `Break your fast now: your health flags cap fasting at ${cap} h.` });
  if (i.fastHours >= 24) out.push({ id: 'G7', level: 'stop', message: 'Break your fast now. No quest ever asks for more than 24 h without food.' });
  if (i.lightsOutLast3.length >= 3 && i.lightsOutLast3.every(lateLightsOut))
    out.push({ id: 'G8', level: 'info', message: 'Most recovery hormones release in deep sleep. Tonight: phone off 23:00.' });
  const risky = i.supplements.filter((s) => /creatine|zinc/i.test(s));
  if (risky.length) out.push({ id: 'G9', level: 'info', message: `${risky.join(', ')}: ask a doctor first (gout/kidney).` });
  flagReminders(i.flags).forEach((m, k) => out.push({ id: `F${k + 1}`, level: 'info', message: m }));
  return out;
}

/** G4: a joint flagged hot/swollen locks legs for 3 days (flag day + 2). */
export function jointLockActive(flagDays: string[], todayKey: string): boolean {
  return flagDays.some((d) => d <= todayKey && addDays(d, 2) >= todayKey);
}
