import { describe, expect, it } from 'vitest';
import { bmi, bmiBand, buildFor, estBodyFat, fatFromBmi, healthyTarget, rankStages } from './physique';

describe('physique', () => {
  it('BMI for the seed profile (86 kg, 160 cm)', () => {
    expect(bmi(86, 160)).toBe(33.6);
    expect(bmiBand(33.6)).toBe('obese');
    expect(bmiBand(22)).toBe('healthy');
  });

  it('estimates body fat roughly (Deurenberg)', () => {
    expect(estBodyFat(33.6, 35, 'male')).toBe(32);
    expect(estBodyFat(22, 30, 'female')).toBeGreaterThan(estBodyFat(22, 30, 'male'));
  });

  it('healthy range and lean target for 160 cm', () => {
    const t = healthyTarget(160, 'male');
    expect(t.minKg).toBe(47.4);
    expect(t.maxKg).toBe(63.7);
    expect(t.idealKg).toBe(56.3);
  });

  it('fat value clamps −0.3..1', () => {
    expect(fatFromBmi(15)).toBe(-0.3);
    expect(fatFromBmi(19)).toBe(0);
    expect(fatFromBmi(45)).toBe(1);
  });

  it('rank stages run from start weight to goal with growing muscle', () => {
    const s = rankStages({ heightCm: 160, startWeightKg: 86, goalWeightKg: 58 });
    expect(s.map((x) => x.rank)).toEqual(['E', 'D', 'C', 'B', 'A', 'S']);
    expect(s[0].kg).toBe(86);
    expect(s[5].kg).toBe(58);
    expect(s[5].bmi).toBe(22.7);
    for (let i = 1; i < s.length; i++) {
      expect(s[i].build.fat).toBeLessThan(s[i - 1].build.fat);
      expect(s[i].build.muscle).toBeGreaterThan(s[i - 1].build.muscle);
    }
    expect(buildFor(86, 160, 'E').fat).toBeGreaterThan(0.8);
  });
});
