import { describe, expect, it } from 'vitest';
import {
  eatWindowFrom, emptySurvey, excludedFoods, fitnessLevel, flagsFromSurvey, hydroFrom, lifestyle, projection, rankCap, surveyPageReady,
  tips, wellness, whyDraft, type SurveyAnswers,
} from './survey';
import { FOODS } from '@/data';

const a = (p: Partial<SurveyAnswers>): SurveyAnswers => ({ ...emptySurvey(), ...p });
const flags = { gout: false, knee: false, nerve: false, other: '' };

describe('survey scoring', () => {
  it('rates fitness from training, stairs, walks and recent shape', () => {
    expect(fitnessLevel(a({ exercise: 'never', stairs: 'veryOut', walks: 'rarely', bestShape: 'never' }))).toBe('beginner');
    expect(fitnessLevel(a({ exercise: 'weekly', stairs: 'okOne', walks: '3to4', bestShape: 'gt3' }))).toBe('intermediate');
    expect(fitnessLevel(a({ exercise: 'daily', stairs: 'fineMany', walks: 'daily', bestShape: 'lt1' }))).toBe('advanced');
  });
  it('maps the typical day to an activity level', () => {
    expect(lifestyle(a({ day: 'sitting', walks: 'rarely', exercise: 'never' }))).toBe('sedentary');
    expect(lifestyle(a({ day: 'onFeet', exercise: 'daily' }))).toBe('veryActive');
    expect(lifestyle(a({ day: 'breaks' }))).toBe('light');
  });
  it('can only lower the starting rank, never raise it', () => {
    expect(rankCap(a({ exercise: 'never' }))).toBe('E');
    expect(rankCap(a({ exercise: 'daily', stairs: 'fineMany', walks: 'daily', bestShape: 'lt1', lifeStage: 'postpartum' }))).toBe('E');
    expect(rankCap(a({ exercise: 'daily', stairs: 'fineMany', walks: 'daily', bestShape: 'lt1' }))).toBe('C');
  });
  it('chooses a program from the goal, BMI and life stage', () => {
    const w = { sex: 'female' as const, heightCm: 160, weightKg: 80, goalKg: 60, age: 30 };
    expect(wellness(a({ mainGoal: 'lose' }), w).program).toBe('fatLoss');
    expect(wellness(a({ mainGoal: 'lose' }), { ...w, weightKg: 55 }).program).toBe('recomp');
    expect(wellness(a({ mainGoal: 'muscle' }), w).goalType).toBe('recomp');
    expect(wellness(a({ lifeStage: 'postpartum' }), w).program).toBe('postpartum');
    expect(wellness(a({ lifeStage: 'pregnant' }), w).program).toBe('pregnancy');
  });
  it('requires the core answers on each page', () => {
    expect(surveyPageReady.goal(a({}))).toBe(false);
    expect(surveyPageReady.goal(a({ mainGoal: 'fit' }))).toBe(true);
    expect(surveyPageReady.lifestyle(a({ energy: 'low', sleep: 'lt5' }))).toBe(false);
  });
});

describe('derived settings', () => {
  it('builds an eating window from meal times', () => {
    expect(eatWindowFrom(a({ breakfast: 'skip', lunch: '12to14', dinner: '18to20' }))).toEqual({ start: '12:00', end: '20:00' });
    expect(eatWindowFrom(a({ breakfast: '6to8', lunch: '12to14', dinner: '20to22' }))).toEqual({ start: '06:00', end: '21:00' });
    expect(eatWindowFrom(a({ breakfast: 'skip', lunch: 'skip', dinner: 'skip' }))).toBeNull();
  });
  it('starts low water drinkers lower, except with gout', () => {
    expect(hydroFrom(a({ water: 'two' }), false)).toEqual({ training: 9, rest: 8 });
    expect(hydroFrom(a({ water: 'two' }), true)).toBeNull();
    expect(hydroFrom(a({ water: 'sixPlus' }), false)).toBeNull();
  });
  it('turns sensitive joints and life stage into health rules', () => {
    const f = flagsFromSurvey(a({ sensitive: ['knees', 'back'], lifeStage: 'postpartum' }), flags);
    expect([f.knee, f.back, f.pregnancy]).toEqual([true, true, true]);
  });
  it('diet filters remove only foods that exist', () => {
    const ids = new Set(FOODS.foods.map((f) => f.id));
    for (const d of ['pescatarian', 'vegetarian', 'vegan', 'lowCarb'] as const) for (const id of excludedFoods(d, ['lactose', 'gluten'])) expect(ids.has(id)).toBe(true);
    expect(excludedFoods('vegan').has('paneer')).toBe(true);
    expect(excludedFoods('vegetarian').has('paneer')).toBe(false);
    // Every diet still leaves a protein to build a dish with.
    for (const d of ['everything', 'pescatarian', 'vegetarian', 'vegan', 'lowCarb'] as const) {
      const out = excludedFoods(d, ['lactose', 'gluten']);
      expect(FOODS.foods.some((f) => f.group === 'protein' && !out.has(f.id))).toBe(true);
    }
  });
  it('projects at a steady pace to the goal', () => {
    const p = projection(80, 70, 0.5, '2026-12-03')!;
    expect(p.weeks).toBe(20);
    expect(p.points[0]).toBe(80);
    expect(p.points[8]).toBe(70);
    expect(projection(60, 65, 0.5, '2026-12-03')).toBeNull();
  });
  it('writes kind tips and a why draft', () => {
    expect(tips(a({ sleep: 'lt5', habits: ['emotional'] }), 24).length).toBe(2);
    expect(tips(a({}), 17).join(' ')).toMatch(/maintenance/);
    expect(whyDraft(a({ motivations: ['energy', 'family'] }))).toBe('To have energy for my day and keep up with the people I love.');
  });
});
