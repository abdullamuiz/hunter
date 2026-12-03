import { describe, expect, it } from 'vitest';
import { baselineSteps, circuitReady, expectedRounds, moveBlock, MOVES, repsDone, repsFor, safeMoves, scoreBaseline, type Baseline, type BodyCtx } from './baseline';

const flags = { gout: false, knee: false, nerve: false, other: '' };
const ctx = (over: Partial<BodyCtx> = {}): BodyCtx => ({ bmi: 23, age: 30, flags, equipment: ['chair', 'table'], ...over });
const ids = (c: BodyCtx, mode: 'home' | 'gym' = 'home') => safeMoves(mode, c).map((m) => m.id);
const bl = (picks: [string, number, number?][], rounds: number, extraReps = 0, mode: 'home' | 'gym' = 'home'): Baseline =>
  ({ mode, rounds, extraReps, picks: picks.map(([id, reps, loadKg]) => ({ id, reps, loadKg })) });

describe('safe moves', () => {
  it('a fit body sees every home move', () => expect(ids(ctx())).toHaveLength(MOVES.filter((m) => m.mode === 'home').length));
  it('BMI 40+: no floor work, no push-ups, no jumping; standing options remain in every pattern', () => {
    const s = ids(ctx({ bmi: 42 }));
    for (const x of ['pushup', 'knee_pushup', 'situp', 'crunch', 'dead_bug', 'jumping_jack', 'reverse_lunge']) expect(s).not.toContain(x);
    for (const x of ['wall_pushup', 'incline_pushup', 'sit_to_stand', 'knee_raise', 'march']) expect(s).toContain(x);
  });
  it('BMI 30–35: no floor push-ups or sit-ups yet, crunches allowed', () => {
    const s = ids(ctx({ bmi: 32 }));
    expect(s).not.toContain('pushup');
    expect(s).not.toContain('situp');
    expect(s).toContain('crunch');
  });
  it('flags: knee, back, nerve, gout, pregnancy and doctor checks hold moves back', () => {
    expect(ids(ctx({ flags: { ...flags, knee: true } }))).not.toContain('bw_squat');
    expect(ids(ctx({ flags: { ...flags, back: true } }))).not.toContain('crunch');
    expect(ids(ctx({ flags: { ...flags, nerve: true } }))).not.toContain('situp');
    expect(ids(ctx({ flags: { ...flags, gout: true } }))).not.toContain('jumping_jack');
    expect(ids(ctx({ flags: { ...flags, pregnancy: true } }))).not.toContain('dead_bug');
    expect(ids(ctx({ flags: { ...flags, heart: true } }))).not.toContain('pushup');
  });
  it('furniture: no table → no table moves', () => expect(ids(ctx({ equipment: ['chair'] }))).not.toContain('table_row'));
  it('gym: big bodies keep machines, lose the bench', () => {
    const s = ids(ctx({ bmi: 41 }), 'gym');
    expect(s).toContain('chest_press');
    expect(s).toContain('leg_press');
    expect(s).not.toContain('db_bench');
  });
  it('every body has at least one move in each required pattern', () => {
    for (const bmi of [22, 31, 37, 45]) for (const mode of ['home', 'gym'] as const) {
      const all = { ...flags, knee: true, back: true, nerve: true, gout: true, shoulder: true, heart: true };
      const s = safeMoves(mode, ctx({ bmi, flags: all }));
      for (const p of ['push', 'legs', 'core']) expect(s.some((m) => m.pattern === p), `${mode} bmi ${bmi} ${p}`).toBe(true);
    }
  });
  it('reasons are given for held-back moves', () => expect(moveBlock(MOVES.find((m) => m.id === 'pushup')!, ctx({ bmi: 42 }))).toMatch(/floor/));
});

describe('rounds and reps', () => {
  it('bigger bodies get smaller rounds', () => {
    const sq = MOVES.find((m) => m.id === 'bw_squat')!;
    expect(repsFor(sq, ctx())).toBe(12);
    expect(repsFor(sq, ctx({ bmi: 32 }))).toBe(10);
    expect(repsFor(sq, ctx({ bmi: 38 }))).toBe(7);
  });
  it('circuit needs push + legs + core, max 4 moves', () => {
    expect(circuitReady(bl([['pushup', 5], ['bw_squat', 12]], 0).picks)).toBe(false);
    expect(circuitReady(bl([['pushup', 5], ['bw_squat', 12], ['situp', 10]], 0).picks)).toBe(true);
  });
  it('a 3-move circuit fits ~6–10 rounds in 20 minutes', () => {
    const r = expectedRounds(bl([['pushup', 5], ['bw_squat', 12], ['situp', 10]], 0).picks);
    expect(r).toBeGreaterThanOrEqual(6);
    expect(r).toBeLessThanOrEqual(12);
  });
  it('partial round is filled in circuit order', () => {
    expect(repsDone(bl([['pushup', 5], ['bw_squat', 12], ['situp', 10]], 3, 9))).toEqual({ pushup: 20, bw_squat: 40, situp: 30 });
  });
});

describe('score', () => {
  it('10 rounds of push-ups / squats / sit-ups → C', () => expect(scoreBaseline(bl([['pushup', 5], ['bw_squat', 12], ['situp', 10]], 10), 72, 'male').tier).toBe('C'));
  it('7 rounds of table push-ups / squats / crunches → D', () => expect(scoreBaseline(bl([['incline_pushup', 8], ['bw_squat', 12], ['crunch', 12]], 7), 72, 'male').tier).toBe('D'));
  it('many rounds of the gentlest moves stay E (level gate, not just volume)', () =>
    expect(scoreBaseline(bl([['wall_pushup', 10], ['sit_to_stand', 10], ['knee_raise', 16]], 25), 72, 'male').tier).toBe('E'));
  it('women score upper-body moves 1.25×', () => {
    const b = bl([['incline_pushup', 8], ['bw_squat', 12], ['crunch', 12]], 6);
    expect(scoreBaseline(b, 60, 'female').points).toBeGreaterThan(scoreBaseline(b, 60, 'male').points);
  });
  it('gym: load relative to body weight matters, a heavy machine press counts as level 3', () => {
    const light = bl([['chest_press', 10, 15], ['leg_press', 12, 40], ['cable_crunch', 12, 20]], 8, 0, 'gym');
    const heavy = bl([['chest_press', 10, 40], ['leg_press', 12, 90], ['cable_crunch', 12, 25]], 8, 0, 'gym');
    expect(scoreBaseline(heavy, 70, 'male').points).toBeGreaterThan(scoreBaseline(light, 70, 'male').points * 1.8);
    expect(scoreBaseline(heavy, 70, 'male').levels.push).toBe(3);
  });
  it('zero rounds → E', () => expect(scoreBaseline(bl([['pushup', 5], ['bw_squat', 12], ['situp', 10]], 0, 14), 72, 'male').tier).toBe('E'));
});

describe('starting steps', () => {
  const trees = { push: ['wall_pushup', 'incline_pushup_high', 'incline_pushup_low', 'pushup', 'decline_pushup'], squat: ['box_squat', 'bw_squat', 'tempo_squat', 'split_squat'] };
  const find = (id: string) => { const t = Object.entries(trees).find(([, v]) => v.includes(id)); return t ? { tree: t[0], ids: t[1] } : null; };
  it('≥ 8 rounds → one past the move, 4–7 → the move, fewer → one easier', () => {
    expect(baselineSteps(bl([['incline_pushup', 8], ['bw_squat', 12]], 9), find)).toEqual({ push: 'incline_pushup_low', squat: 'tempo_squat' });
    expect(baselineSteps(bl([['incline_pushup', 8], ['bw_squat', 12]], 5), find)).toEqual({ push: 'incline_pushup_high', squat: 'bw_squat' });
    expect(baselineSteps(bl([['wall_pushup', 8], ['bw_squat', 12]], 2), find)).toEqual({ push: 'wall_pushup', squat: 'box_squat' });
  });
});
