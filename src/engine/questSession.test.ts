import { describe, expect, it } from 'vitest';
import { applyVariants, endSession, expectedWorkMs, feedback, shiftLevel, shiftPreview, startSession, toggleRest, totals, SEGMENT_CAP_MS, type QuestSessionLog } from './questSession';
import { questItems } from './dailyQuest';
import type { DailyQuestProgress } from './types';

const F = { kneePain: 0, thighTingling14Max: 0, runningLocked: true, jointHotSwollen: false };
const E = questItems('E', F);
const full: DailyQuestProgress = { push: 30, core: 180, legs: 40, walk: 0, claimed: false, excused: false, substitutions: [] };
const M = 60000;

const run = (workMin: number, rests: number, restMin: number) => {
  let s = startSession(0), t = 0;
  for (let i = 0; i < rests; i++) { t += (workMin * M) / (rests + 1); s = toggleRest(s, t); t += (restMin * M) / rests; s = toggleRest(s, t); }
  t += (workMin * M) / (rests + 1);
  return endSession(s, t);
};

describe('quest session timer', () => {
  it('splits time into work and rest and counts breaks', () => {
    let s = startSession(0);
    s = toggleRest(s, 5 * M);
    expect(totals(s, 6 * M)).toMatchObject({ work: 5 * M, rest: M });
    s = toggleRest(s, 6.5 * M);
    s = endSession(s, 10 * M);
    expect([s.workMs, s.restMs, s.rests, s.state]).toEqual([8.5 * M, 1.5 * M, 1, 'done']);
  });
  it('a forgotten timer stops counting after 2 hours', () => {
    expect(totals(startSession(0), 5 * 60 * M).work).toBe(SEGMENT_CAP_MS);
  });
  it('estimates a steady pace for the strength items only', () => {
    expect(expectedWorkMs(E)).toBe((30 * 3 + 180 + 40 * 3) * 1000 + 3 * 30000);
  });
});

describe('feedback', () => {
  it('too hard when unfinished or rated too hard: offers easier moves', () => {
    const fb = feedback(run(10, 2, 2), E, { ...full, push: 10 }, 'hard', []);
    expect(fb.verdict).toBe('tooHard');
    expect(fb.suggest).toBe('easier');
  });
  it('offers harder moves only after three easy sessions in a row', () => {
    const easy: QuestSessionLog = { date: 'd', workMs: 8 * M, restMs: M, rests: 2, done: true, feel: 'easy', verdict: 'tooEasy' };
    expect(feedback(run(7, 2, 1), E, full, 'easy', [easy]).suggest).toBeNull();
    expect(feedback(run(7, 2, 1), E, full, 'easy', [easy, easy]).suggest).toBe('harder');
  });
  it('flags long breaks and compares with last time', () => {
    const prev: QuestSessionLog = { date: 'd', workMs: 12 * M, restMs: 4 * M, rests: 2, done: true, feel: 'right', verdict: 'right' };
    const fb = feedback(run(8, 2, 6), E, full, 'right', [prev]);
    expect(fb.lines.join(' ')).toMatch(/breaks average 3:00/);
    expect(fb.lines.join(' ')).toMatch(/faster than last time/);
  });
});

describe('easier/harder moves', () => {
  it('changes the move, never the target', () => {
    const h = applyVariants(E, { push: 1, legs: 1, core: 1 });
    expect(h.map((i) => i.label)).toEqual(['Push-ups', 'Plank / hollow hold', 'Squats', 'Walk']);
    expect(h.map((i) => i.target)).toEqual(E.map((i) => i.target));
    expect(applyVariants(E, { push: -1 })[0].label).toBe('Wall push-ups');
  });
  it('health swaps win and knee care caps the legs at squats', () => {
    const knee = questItems('E', { ...F, kneePain: 5 });
    expect(applyVariants(knee, { legs: 2 }).find((i) => i.key === 'legs')!.label).toBe('Glute bridges');
    expect(applyVariants(E, { legs: 2 }, { knee: true }).find((i) => i.key === 'legs')!.label).toBe('Squats');
  });
  it('stays within two steps and previews the change', () => {
    expect(shiftLevel(shiftLevel(shiftLevel({}, 1), 1), 1)).toEqual({ push: 2, legs: 2, core: 2 });
    expect(shiftPreview(E, undefined, 1)).toContain('Incline push-ups → Push-ups');
  });
});
