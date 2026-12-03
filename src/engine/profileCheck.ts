// Is the profile's body baseline usable? Height, starting weight, goal weight, waist and age must be real numbers
// in a sensible range; without them the figure, BMI, body fat and rank weight targets cannot be worked out.
import type { Profile } from './types';

const ok = (n: unknown, lo: number, hi: number) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;

export type BaselineField = 'heightCm' | 'startWeightKg' | 'goalWeightKg' | 'startWaistCm' | 'age';

export function missingBaseline(p: Pick<Profile, BaselineField>): BaselineField[] {
  const out: BaselineField[] = [];
  if (!ok(p.heightCm, 120, 230)) out.push('heightCm');
  if (!ok(p.startWeightKg, 30, 300)) out.push('startWeightKg');
  if (!ok(p.goalWeightKg, 30, 300)) out.push('goalWeightKg');
  if (!ok(p.startWaistCm, 40, 250)) out.push('startWaistCm');
  if (!ok(p.age, 13, 100)) out.push('age');
  return out;
}

export const baselineComplete = (p: Pick<Profile, BaselineField>) => missingBaseline(p).length === 0;
