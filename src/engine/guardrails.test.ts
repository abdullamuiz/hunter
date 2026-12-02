import { describe, expect, it } from 'vitest';
import { evaluateGuardrails, fastLossActive, jointLockActive, lateLightsOut, runningUnlocked, runningWeightKg, tinglingRising, type GuardInput } from './guardrails';
import { bmr, calorieTarget, proteinRange } from './nutrition';
import { nightlyReport, weeklyReport, type ReportDay } from './report';

const flags = { gout: true, knee: true, nerve: true, other: '' };
const base: GuardInput = {
  flags, avgNow: 84, avgPrev: 84.5, avgPrev2: 85, cups: 8, cupTarget: 12, nowLocalMin: 600, mealTagsLast7: [], todayMealTags: [],
  kneePain: 0, jointLockActive: false, tinglingLast3: [0, 0, 0], lightsOutLast3: [], supplements: [], fastHours: 0,
};
const ids = (i: Partial<GuardInput>) => evaluateGuardrails({ ...base, ...i }).map((g) => `${g.id}:${g.level}`);

describe('guardrails', () => {
  it('G1 fires only after two weeks above 1.2 kg/week', () => {
    expect(fastLossActive(82, 83.3, 84.6)).toBe(true);
    expect(fastLossActive(82, 83.3, 84)).toBe(false);
    expect(ids({ avgNow: 82, avgPrev: 83.3, avgPrev2: 84.6 })).toContain('G1:warn');
  });
  it('G2 at 17:00 under half the target', () => {
    expect(ids({ nowLocalMin: 17 * 60, cups: 5 })).toContain('G2:info');
    expect(ids({ nowLocalMin: 17 * 60, cups: 6 })).not.toContain('G2:info');
  });
  it('G3 purines only for users with a gout flag', () => {
    const tags = [['red meat'], ['shellfish'], ['organ meat'], ['chicken']];
    expect(ids({ mealTagsLast7: tags })).toContain('G3:warn');
    expect(ids({ mealTagsLast7: tags, flags: { ...flags, gout: false } })).not.toContain('G3:warn');
    expect(ids({ todayMealTags: ['sugary drink'] })).toContain('G3:info');
  });
  it('G4 joint flag is a stop and locks legs for 3 days', () => {
    expect(ids({ jointLockActive: true })).toContain('G4:stop');
    expect(ids({ kneePain: 4 })).toContain('G4:warn');
    expect(jointLockActive(['2026-12-02'], '2026-12-04')).toBe(true);
    expect(jointLockActive(['2026-12-02'], '2026-12-05')).toBe(false);
  });
  it('G5 rising tingling three days in a row', () => {
    expect(tinglingRising([1, 2, 3])).toBe(true);
    expect(tinglingRising([1, 3, 3])).toBe(false);
    expect(ids({ tinglingLast3: [1, 2, 4] })).toContain('G5:warn');
  });
  it('G6 running gate: ≤ 80 kg, knee ≤ 1 for 14 days, phase ≥ 2', () => {
    expect(runningWeightKg(86, 58)).toBe(80);
    expect(runningUnlocked(80, 86, 58, 1, 2)).toBe(true);
    expect(runningUnlocked(80.1, 86, 58, 0, 2)).toBe(false);
    expect(runningUnlocked(79, 86, 58, 2, 2)).toBe(false);
    expect(runningUnlocked(79, 86, 58, 0, 1)).toBe(false);
  });
  it('G7 24 h break-now and G8 late nights', () => {
    expect(ids({ fastHours: 24 })).toContain('G7:stop');
    expect(lateLightsOut('01:30')).toBe(true);
    expect(lateLightsOut('23:30')).toBe(false);
    expect(ids({ lightsOutLast3: ['01:10', '02:00', '01:45'] })).toContain('G8:info');
  });
  it('G9 creatine/zinc → ask a doctor', () => {
    expect(evaluateGuardrails({ ...base, supplements: ['Creatine 5 g'] })[0].message).toMatch(/ask a doctor/);
  });
});

describe('nutrition', () => {
  it('Mifflin-St Jeor: at 86 kg ≈ 1,850 kcal', () => {
    expect(bmr(86, 160, 35, 'male')).toBe(1690);
    expect(calorieTarget(86, 160, 35, 'male')).toBeGreaterThanOrEqual(1840);
    expect(calorieTarget(86, 160, 35, 'male')).toBeLessThanOrEqual(1880);
  });
  it('floors at 1,500 kcal', () => {
    expect(calorieTarget(45, 150, 60, 'female', 1.2)).toBe(1500);
  });
  it('protein ≈ 95–110 g for a 58 kg goal', () => {
    expect(proteinRange(58)).toEqual([95, 110]);
  });
});

describe('nightly report', () => {
  const day: ReportDay = {
    date: '2026-12-02', dayN: 1, week: 1, phase: 1, deload: false, rank: 'E', level: 1, xp: 120, xpToNext: 500, streak: 0, best: 0, shields: 1,
    weightToday: 86, avg7: 86, deltaWeek: null, waist: 102.7, waistDate: '2026-12-02', goal: 58,
    dq: { pct: 0.5, status: 'not claimed', items: [{ label: 'Incline push-ups', value: 30, target: 30, unit: 'reps' }] },
    penalty: 'none', gold: 40, statPoints: 0, focus: 'none', cups: 8, cupTarget: 12, hydrated: false,
    fast: { hours: 16.2, cups: 4, stages: [12, 16], endedBy: 'break' }, habits: ['Zero rotis today'], shadows: [], mealTags: ['chicken'],
    training: 'Rest day: walk 30 min', journal: { energy: 4, mood: 4, knee: 1, tingling: 2, win: 'Walked', tomorrow: 'Gate' },
    mainBoss: 'The First Kilo 1/1 HP', sideBoss: 'Seven-Day Sentinel 7/7', guardrails: [],
  };
  it('matches the documented headings', () => {
    const t = nightlyReport(day);
    expect(t.split('\n')[0]).toBe('# HUNTER REPORT — 2026-12-02 (Day 1 · Week 1 · Phase 1)');
    for (const h of ['## Body', '## Daily Quest (50% · not claimed)', '## Vitals', '## Training', '## Journal', '## Bosses', '## Guardrails active'])
      expect(t).toContain(h);
    expect(t).toContain('Water 8/12 cups · Stealth fast 16.2 h (water during fast 4/4, stages 12/16, ended by break)');
    expect(t).toContain('Guardrails active\nnone');
  });
  it('marks deload weeks and missing values', () => {
    const t = nightlyReport({ ...day, deload: true, weightToday: null, journal: null });
    expect(t).toContain('· DELOAD)');
    expect(t).toContain('Weight today: — kg');
  });
  it('weekly report has a summary header', () => {
    const t = weeklyReport([day, day], { avgWeight: 85.6, adherencePct: 71.4, sessions: 3, waterAvg: 10.5 });
    expect(t).toContain('Avg weight 85.6 kg · Daily Quest adherence 71% · Sessions 3 · Water avg 10.5 cups');
  });
});
