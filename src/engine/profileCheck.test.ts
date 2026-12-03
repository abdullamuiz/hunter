import { describe, expect, it } from 'vitest';
import { baselineComplete, missingBaseline } from './profileCheck';

const good = { heightCm: 160, startWeightKg: 86, goalWeightKg: 58, startWaistCm: 102.7, age: 35 };

describe('profile baseline check', () => {
  it('accepts real numbers', () => expect(baselineComplete(good)).toBe(true));
  it('flags NaN, zero and out-of-range values', () => {
    expect(missingBaseline({ ...good, heightCm: NaN, startWeightKg: 0, startWaistCm: 400 })).toEqual(['heightCm', 'startWeightKg', 'startWaistCm']);
    expect(missingBaseline({ ...good, age: null as unknown as number })).toEqual(['age']);
  });
});
