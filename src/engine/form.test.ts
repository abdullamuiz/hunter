import { describe, expect, it } from 'vitest';
import { DAILY_QUEST, EXERCISES } from '@/data';
import { GYM_MOVES } from './gymQuest';
import { WORKOUTS, recoveryItems, newPostpartum } from './postpartum';
import { GUIDES, guideFor, movesIn, patternFor, propFor } from './form';
import { faultMotions, goodMotion, motionBox, poseAt, solve } from '@/components/form/poses';

const dq = Object.values(DAILY_QUEST.ranks).flat().flatMap((i) => [i.label, ...(i.alt ? [i.alt.label] : [])]);
const steps = EXERCISES.trees.flatMap((t) => t.steps.map((s) => s.name));
const gym = GYM_MOVES.map((m) => m.name);
const pp = Object.values(WORKOUTS).flatMap((t) => Object.values(t).flatMap((w) => w.map((e) => e.name)));
const rec = [...recoveryItems(undefined, '2026-12-03', true), ...recoveryItems(newPostpartum('2026-12-03', 1), '2026-12-03', false)].map((i) => i.label);

describe('Form Coach coverage', () => {
  it('every Daily Quest, Gate, gym and recovery move has a guide', () => {
    const missing = [...dq, ...steps, ...gym, ...pp, ...rec].flatMap((n) => movesIn(n)).filter((n) => !patternFor(n));
    // Gentle mobility in the recovery quest is described in words only.
    expect(missing.filter((n) => !/ankle circles|shoulder rolls/i.test(n))).toEqual([]);
  });
  it('maps names to the right pattern and prop', () => {
    expect(patternFor('Incline push-ups')).toBe('pushup');
    expect(propFor('Incline push-ups', 'pushup')).toBe('table');
    expect(propFor('Wall Push-up', 'pushup')).toBe('wall');
    expect(patternFor('Knee side plank')).toBe('sidePlank');
    expect(patternFor('Pike Push-up')).toBe('pike');
    expect(patternFor('Sit-to-stands')).toBe('squat');
    expect(propFor('Sit-to-stands', 'squat')).toBe('chair');
    expect(patternFor('Bulgarian Split Squat')).toBe('lunge');
    expect(movesIn('Plank / dead bug')).toEqual(['Plank', 'dead bug']);
    expect(movesIn('Upper body: Lat pulldown, Chest press machine')).toEqual(['Lat pulldown', 'Chest press machine']);
  });
  it('a skill-tree step brings its own setup, cues and safety; recovery adds pelvic floor stop signs', () => {
    const g = guideFor('Glute Bridge', { stepId: 'glute_bridge', recovery: true });
    expect(g.step?.cues.length).toBeGreaterThan(0);
    expect(g.stop.join(' ')).toMatch(/doming/);
  });
});

describe('Form Coach animations', () => {
  it('every pattern animates good form and every animated fault, with finite joints', () => {
    for (const p of Object.keys(GUIDES) as (keyof typeof GUIDES)[]) {
      for (const prop of ['none', 'table', 'wall', 'feetUp', 'chair'] as const) {
        const g = goodMotion(p, prop);
        const faults = faultMotions(p, prop);
        for (const f of GUIDES[p].faults.filter((x) => x.animated)) expect(faults[f.id], `${p}.${f.id}`).toBeDefined();
        for (const mo of [g, ...Object.values(faults)]) {
          for (let ms = 0; ms < mo.period; ms += mo.period / 7) {
            const sk = solve(poseAt(mo, ms));
            for (const pt of [sk.hip, sk.shoulder, sk.head, ...sk.elbows, ...sk.hands, ...sk.knees, ...sk.toes]) expect(pt.every(Number.isFinite)).toBe(true);
          }
          expect(motionBox(mo, p, prop).every(Number.isFinite)).toBe(true);
        }
      }
    }
  });
});
