import { describe, expect, it } from 'vitest';
import { bestBodyFat, bodyChecks, navyBodyFat, placeHunter, trialView, type BodyIn } from './placement';

const fitTests = { push: 30, pushFloor: 20, pull: 18, squat: 50, splitSquat: 12, hinge: 30, core: 90, hollow: 30, walk1k: 10 };
const lean = (over: Partial<BodyIn> = {}): BodyIn => ({ sex: 'male', heightCm: 178, waistCm: 80, fat: { pct: 15, source: 'scan' }, ...over });

describe('navy tape method', () => {
  it('male: waist, neck, height', () => expect(navyBodyFat('male', 178, 85, 38)).toBeCloseTo(16.4, 0));
  it('Muiz-like numbers land near his scan', () => expect(navyBodyFat('male', 160, 102.7, 40)!).toBeGreaterThan(28));
  it('female needs hips (lower-body fat counts)', () => {
    expect(navyBodyFat('female', 165, 75, 33)).toBeNull();
    const narrow = navyBodyFat('female', 165, 75, 33, 95)!;
    const wideHips = navyBodyFat('female', 165, 75, 33, 115)!;
    expect(wideHips).toBeGreaterThan(narrow + 4);
  });
});

describe('best body fat', () => {
  it('scan wins, else tape blended with BMI, else BMI', () => {
    expect(bestBodyFat(30, 20, 18)).toEqual({ pct: 18, source: 'scan' });
    expect(bestBodyFat(30, 20)).toEqual({ pct: 25, source: 'tape+BMI' });
    expect(bestBodyFat(30, null).source).toBe('BMI');
  });
});

describe('placement', () => {
  it('fit and strong → C (the cap)', () => expect(placeHunter(lean(), fitTests, false).rank).toBe('C'));
  it('the lower of body and strength wins', () => {
    const p = placeHunter(lean(), { ...fitTests, pushFloor: 6, splitSquat: 0 }, false);
    expect(p).toEqual({ rank: 'D', body: 'C', strength: 'D' });
  });
  it('slim waist but fat stored on the hips holds a woman back', () => {
    const b = lean({ sex: 'female', heightCm: 165, waistCm: 78, hipCm: 112, fat: { pct: 33, source: 'tape+BMI' } });
    expect(placeHunter(b, fitTests, false).body).toBe('E');
  });
  it('waist ÷ hip is checked when hips are logged', () => {
    expect(bodyChecks('C', lean({ hipCm: 85 })).find((c) => c.label.startsWith('Waist ÷ hip'))!.met).toBe(false);
  });
  it('Muiz starts at E', () => {
    expect(placeHunter({ sex: 'male', heightCm: 160, waistCm: 102.7, fat: { pct: 35.5, source: 'scan' } }, { push: 10, squat: 12, core: 20, pull: 6 }, false).rank).toBe('E');
  });
  it('walk time must be done (0 = not done)', () => expect(placeHunter(lean(), { ...fitTests, walk1k: 0 }, false).strength).toBe('E'));
});

describe('trial', () => {
  const p = { status: 'trial' as const, startDay: '2026-12-05', estimate: 'C' as const };
  it('needs 7 days and all evidence', () => {
    const e = { weighIns: 4, waistLogged: true, claims: 5 };
    expect(trialView(p, '2026-12-10', e).canRetest).toBe(true);
    expect(trialView(p, '2026-12-11', e).ready).toBe(false); // no retest yet
    expect(trialView({ ...p, retest: fitTests }, '2026-12-11', e).ready).toBe(true);
    expect(trialView({ ...p, retest: fitTests }, '2026-12-10', e).ready).toBe(false); // day 6
  });
  it('expires after 14 days', () => expect(trialView(p, '2026-12-19', { weighIns: 0, waistLogged: false, claims: 0 }).expired).toBe(true));
});
