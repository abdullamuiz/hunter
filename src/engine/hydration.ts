import { SYSTEM } from '@/data';

const HY = SYSTEM.hydration;
export const CUP_ML = HY.cupMl;
export const HYDRATED_BEFORE_MIN = 17 * 60;

export interface TargetOpts { trainingDay: boolean; targetTraining?: number; targetRest?: number; g1Active?: boolean; vitFocus?: number }

/** 12 cups training / 10 rest; +2 cups (0.5 L) while G1 is active; +1 cup per 3 VIT focus points. */
export function cupTarget(o: TargetOpts): number {
  const base = o.trainingDay ? (o.targetTraining ?? HY.targetTraining) : (o.targetRest ?? HY.targetRest);
  return base + (o.g1Active ? 2 : 0) + Math.floor((o.vitFocus ?? 0) / 3);
}

export const maxCups = (target: number) => target + 8;

export interface CupResult {
  cups: number;
  xp: number; // XP to award for this action (key `cup:n`)
  targetBonus: number; // +30 when the target is reached
  hydratedBuff: boolean; // newly earned
  capped: boolean;
  message?: string;
}

/** Log one cup. +5 per cup up to target, +30 at target, HYDRATED if hit before 17:00. Cap at target + 8. */
export function addCup(cups: number, target: number, nowLocalMin: number, alreadyBuffed: boolean): CupResult {
  if (cups >= maxCups(target)) return { cups, xp: 0, targetBonus: 0, hydratedBuff: false, capped: true, message: "That's plenty for today." };
  const n = cups + 1;
  const xp = n <= target ? HY.xpPerCup : 0;
  const hit = n === target;
  const buff = hit && !alreadyBuffed && nowLocalMin < HYDRATED_BEFORE_MIN;
  return { cups: n, xp, targetBonus: hit ? HY.xpTarget : 0, hydratedBuff: buff, capped: false };
}

/** Remove one cup: returns the XP keys to reverse (cup XP and the target bonus if dropping below target). */
export function removeCup(cups: number, target: number): { cups: number; reverseKeys: string[] } {
  if (cups <= 0) return { cups: 0, reverseKeys: [] };
  const keys = [`cup:${cups}`];
  if (cups === target) keys.push('cup:target');
  return { cups: cups - 1, reverseKeys: keys };
}

export type HydroStatus = 'DEHYDRATED — DRINK NOW' | 'BUILDING' | 'ALMOST THERE' | 'TARGET HIT' | 'THAT’S PLENTY';

export function hydroStatus(cups: number, target: number): HydroStatus {
  if (cups >= maxCups(target)) return 'THAT’S PLENTY';
  if (cups >= target) return 'TARGET HIT';
  const p = cups / target;
  if (p >= 0.75) return 'ALMOST THERE';
  if (p >= 0.34) return 'BUILDING';
  return 'DEHYDRATED — DRINK NOW';
}

/** G2: by 17:00 below half the target → nudge. */
export function lowWaterAt17(cups: number, target: number, nowLocalMin: number): boolean {
  return nowLocalMin >= HYDRATED_BEFORE_MIN && cups < target / 2;
}

export function litres(cups: number): string {
  return ((cups * CUP_ML) / 1000).toFixed(1);
}
