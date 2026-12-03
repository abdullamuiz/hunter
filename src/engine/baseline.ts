// The 20-minute Baseline: a gentle AMRAP circuit (as many rounds as possible) the hunter builds from safe moves.
// Pick one Push, one Legs and one Core move (+ one optional Extra). One round = every move once. Repeat for 20 minutes,
// resting whenever needed. The score sets starting steps and the strength side of placement.
// Moves are filtered by the hunter's own body (BMI) and health flags: unsafe options are never shown.
import { needsClearance } from './healthFlags';
import type { Equipment, HealthFlags } from './types';

export type BaselineMode = 'home' | 'gym';
export type Pattern = 'push' | 'legs' | 'core' | 'extra';
/** floor: get down on the floor · supine: lie on the back · impact: jumping · deepKnee: deep knee bend ·
 *  spineFlex: spine curling under load · hipFlex: deep hip flexion · wrist: weight on hands · bench: lie on a bench */
export type Tag = 'floor' | 'supine' | 'impact' | 'deepKnee' | 'spineFlex' | 'hipFlex' | 'wrist' | 'bench';

export interface Move {
  id: string;
  mode: BaselineMode;
  pattern: Pattern;
  name: string;
  how: string;
  /** 1 = anyone can start here · 2 = standard · 3 = fit. */
  level: 1 | 2 | 3;
  /** Reps per round before body scaling. */
  reps: number;
  /** Rough seconds per rep (for the round-time estimate). */
  sec: number;
  /** Points per rep (difficulty). */
  pts: number;
  tags: Tag[];
  /** Upper-body pull/push: scored a little higher for women (lower average upper-body strength). */
  upper?: boolean;
  needs?: Equipment;
  /** Weighted gym moves: reference load as a fraction of body weight (points scale with load). */
  loadRef?: number;
  /** Skill-tree step this move maps to, for starting steps. */
  step?: string;
}

const M = (m: Omit<Move, 'tags'> & { tags?: Tag[] }): Move => ({ tags: [], ...m });

export const MOVES: Move[] = [
  // ---- Home: no equipment (a wall, a chair and a table count as home furniture) ----
  M({ id: 'wall_pushup', mode: 'home', pattern: 'push', level: 1, reps: 10, sec: 2.5, pts: 0.4, upper: true, step: 'wall_pushup', name: 'Wall push-ups', how: 'Hands on a wall at chest height, step back, body straight. Bend the elbows to bring your chest to the wall, push away.' }),
  M({ id: 'incline_pushup', mode: 'home', pattern: 'push', level: 2, reps: 8, sec: 3, pts: 0.7, upper: true, needs: 'table', tags: ['wrist'], step: 'incline_pushup_high', name: 'Table push-ups', how: 'Hands on a sturdy table edge or kitchen counter, body straight, chest to the edge, full lockout.' }),
  M({ id: 'knee_pushup', mode: 'home', pattern: 'push', level: 2, reps: 8, sec: 3, pts: 0.7, upper: true, tags: ['floor', 'wrist'], step: 'incline_pushup_low', name: 'Knee push-ups', how: 'On the floor, knees down, body straight from knees to head. Chest to a fist’s height, push back up.' }),
  M({ id: 'pushup', mode: 'home', pattern: 'push', level: 3, reps: 5, sec: 3, pts: 1.2, upper: true, tags: ['floor', 'wrist'], step: 'pushup', name: 'Push-ups', how: 'Hands under shoulders, body straight from head to heels, chest to a fist’s height, full lockout.' }),
  M({ id: 'sit_to_stand', mode: 'home', pattern: 'legs', level: 1, reps: 10, sec: 3, pts: 0.5, needs: 'chair', step: 'box_squat', name: 'Sit-to-stand', how: 'Sit on a sturdy chair, feet flat, stand up tall without using your hands if you can, sit back down slowly.' }),
  M({ id: 'bw_squat', mode: 'home', pattern: 'legs', level: 2, reps: 12, sec: 2.5, pts: 0.7, tags: ['deepKnee'], step: 'bw_squat', name: 'Air squats', how: 'Feet shoulder-width, sit your hips back and down to chair height, stand tall. Heels stay down.' }),
  M({ id: 'reverse_lunge', mode: 'home', pattern: 'legs', level: 3, reps: 10, sec: 3, pts: 0.9, tags: ['deepKnee'], step: 'split_squat', name: 'Reverse lunges', how: 'Step one foot back and lower the back knee towards the floor, step back up. Alternate legs: 10 total.' }),
  M({ id: 'knee_raise', mode: 'home', pattern: 'core', level: 1, reps: 16, sec: 1.5, pts: 0.25, name: 'Standing knee raises', how: 'Stand tall (hold a chair if needed), brace your belly and lift one knee to hip height, then the other. 16 total.' }),
  M({ id: 'dead_bug', mode: 'home', pattern: 'core', level: 2, reps: 10, sec: 3, pts: 0.4, tags: ['floor', 'supine'], step: 'dead_bug', name: 'Dead bugs', how: 'On your back, arms up, knees over hips. Lower opposite arm and leg slowly while the lower back stays pressed down. 10 total.' }),
  M({ id: 'crunch', mode: 'home', pattern: 'core', level: 2, reps: 12, sec: 2, pts: 0.45, tags: ['floor', 'supine', 'spineFlex'], name: 'Crunches', how: 'On your back, knees bent, hands across the chest. Curl your shoulders off the floor, lower with control.' }),
  M({ id: 'situp', mode: 'home', pattern: 'core', level: 3, reps: 10, sec: 2.5, pts: 0.8, tags: ['floor', 'supine', 'spineFlex', 'hipFlex'], name: 'Sit-ups', how: 'On your back, knees bent, feet flat (tuck them under a sofa if needed). Sit all the way up, lower with control.' }),
  M({ id: 'march', mode: 'home', pattern: 'extra', level: 1, reps: 30, sec: 0.6, pts: 0.1, name: 'Marching in place', how: 'March on the spot with high-ish knees and swinging arms. 30 steps total.' }),
  M({ id: 'glute_bridge', mode: 'home', pattern: 'extra', level: 1, reps: 12, sec: 2.5, pts: 0.4, tags: ['floor', 'supine'], step: 'glute_bridge', name: 'Glute bridges', how: 'On your back, feet flat. Squeeze your glutes to lift your hips to a straight line, lower with control.' }),
  M({ id: 'table_row', mode: 'home', pattern: 'extra', level: 2, reps: 6, sec: 3, pts: 1, upper: true, needs: 'table', tags: ['floor', 'supine'], step: 'table_row_bent', name: 'Table rows', how: 'Lie under a sturdy table, knees bent, grip the edge and pull your chest up to it. Test the table first.' }),
  M({ id: 'jumping_jack', mode: 'home', pattern: 'extra', level: 3, reps: 20, sec: 0.8, pts: 0.25, tags: ['impact'], name: 'Jumping jacks', how: 'Jump feet out while the arms go overhead, jump back in. Land softly.' }),

  // ---- Gym: machines and free weights. Pick a load you could lift about 15 times when fresh. ----
  M({ id: 'chest_press', mode: 'gym', pattern: 'push', level: 2, reps: 10, sec: 3, pts: 0.9, upper: true, loadRef: 0.4, step: 'incline_pushup_high', name: 'Chest press machine', how: 'Seat height so the handles are at mid-chest. Press out to straight arms, return slowly. Load: what you could do ~15 times.' }),
  M({ id: 'db_bench', mode: 'gym', pattern: 'push', level: 3, reps: 10, sec: 3, pts: 1.2, upper: true, loadRef: 0.35, tags: ['bench'], step: 'pushup', name: 'Dumbbell bench press', how: 'Lie on a flat bench, dumbbells over the chest. Lower to chest level, press up. Enter both dumbbells together as the load.' }),
  M({ id: 'leg_press', mode: 'gym', pattern: 'legs', level: 2, reps: 12, sec: 3, pts: 0.8, loadRef: 1, step: 'bw_squat', name: 'Leg press', how: 'Feet hip-width mid-platform. Lower until knees reach about 90°, press up without locking the knees hard.' }),
  M({ id: 'goblet_squat', mode: 'gym', pattern: 'legs', level: 3, reps: 10, sec: 3, pts: 1, loadRef: 0.2, tags: ['deepKnee'], step: 'bw_squat', name: 'Goblet squat', how: 'Hold one dumbbell at your chest, sit down between your heels to chair height or lower, stand tall.' }),
  M({ id: 'pallof', mode: 'gym', pattern: 'core', level: 1, reps: 10, sec: 3, pts: 0.35, loadRef: 0.08, name: 'Cable Pallof press', how: 'Stand side-on to a cable at chest height. Press the handle straight out and back without letting it twist you. 5 each side.' }),
  M({ id: 'cable_crunch', mode: 'gym', pattern: 'core', level: 2, reps: 12, sec: 2.5, pts: 0.5, loadRef: 0.3, tags: ['spineFlex'], name: 'Ab crunch machine', how: 'Sit in the machine (or kneel at a cable rope), curl the ribs down towards the hips, return slowly.' }),
  M({ id: 'gym_dead_bug', mode: 'gym', pattern: 'core', level: 2, reps: 10, sec: 3, pts: 0.4, tags: ['floor', 'supine'], step: 'dead_bug', name: 'Dead bugs (mat)', how: 'On a mat on your back, arms up, knees over hips. Lower opposite arm and leg while the lower back stays down. 10 total.' }),
  M({ id: 'lat_pulldown', mode: 'gym', pattern: 'extra', level: 2, reps: 10, sec: 3, pts: 1, upper: true, loadRef: 0.45, step: 'table_row_bent', name: 'Lat pulldown', how: 'Grip just wider than shoulders, pull the bar to the top of your chest, return with control.' }),
  M({ id: 'seated_row', mode: 'gym', pattern: 'extra', level: 2, reps: 10, sec: 3, pts: 1, upper: true, loadRef: 0.45, step: 'table_row_bent', name: 'Seated cable row', how: 'Chest tall, pull the handle to your belly, squeeze the shoulder blades, return slowly.' }),
  M({ id: 'bike', mode: 'gym', pattern: 'extra', level: 1, reps: 10, sec: 6, pts: 0.15, name: 'Bike, 1 min easy', how: 'Stationary bike for 1 minute at a pace where you can still talk. Counts as 10 “reps” per round.' }),
];

export const moveById = (id: string) => MOVES.find((m) => m.id === id);
export const PATTERNS: { id: Pattern; label: string; optional?: boolean }[] = [
  { id: 'push', label: 'Push' }, { id: 'legs', label: 'Legs' }, { id: 'core', label: 'Core' }, { id: 'extra', label: 'Extra', optional: true },
];

export interface BodyCtx { bmi: number; age: number; flags: HealthFlags; equipment: Equipment[] }

/** Why a move is held back for this body, or null if it is safe to offer. */
export function moveBlock(m: Move, c: BodyCtx): string | null {
  const t = (x: Tag) => m.tags.includes(x);
  const f = c.flags;
  if (m.needs && !c.equipment.includes(m.needs)) return `needs a ${m.needs}`;
  if (needsClearance(f) && m.level === 3) return 'held back until a doctor’s OK';
  if (f.pregnancy && (t('supine') || t('impact') || t('spineFlex'))) return 'not advised in pregnancy';
  if (t('impact') && (c.bmi >= 30 || f.knee || f.gout || c.age >= 60)) return 'jumping is hard on the joints';
  if (c.bmi >= 40 && (t('floor') || t('bench'))) return 'getting to the floor comes later';
  if (c.bmi >= 35 && (m.level === 3 || t('floor'))) return 'a gentler version first';
  if (c.bmi >= 30 && m.level === 3 && m.mode === 'home') return 'a gentler version first';
  if (f.knee && t('deepKnee')) return 'deep knee bends wait for a calm knee';
  if (f.back && t('spineFlex')) return 'spine curls held back for the back';
  if (f.nerve && t('hipFlex')) return 'deep hip flexion held back for the thigh nerve';
  if (f.shoulder && t('wrist') && m.level >= 2 && m.id !== 'incline_pushup') return 'shoulder and wrist: incline first';
  return null;
}

export const safeMoves = (mode: BaselineMode, c: BodyCtx) => MOVES.filter((m) => m.mode === mode && !moveBlock(m, c));

/** Reps per round for this body: bigger bodies and doctor-check flags get smaller rounds (never demotivating). */
export function repsFor(m: Move, c: BodyCtx): number {
  let k = 1;
  if (c.bmi >= 35) k *= 0.6; else if (c.bmi >= 30) k *= 0.8;
  if (needsClearance(c.flags)) k *= 0.7;
  return Math.max(m.id === 'march' ? 10 : 4, Math.round(m.reps * k));
}

export interface Pick { id: string; reps: number; loadKg?: number }
export interface Baseline { mode: BaselineMode; picks: Pick[]; rounds: number; extraReps: number; date?: string }

/** A circuit is complete with one Push, one Legs and one Core (Extra optional). */
export function circuitReady(picks: Pick[]): boolean {
  const pats = picks.map((p) => moveById(p.id)?.pattern);
  return (['push', 'legs', 'core'] as Pattern[]).every((x) => pats.includes(x)) && picks.length <= 4;
}

export const ROUND_REST = 1.4; // real rounds include rest and changeovers
export function roundSeconds(picks: Pick[]): number {
  return picks.reduce((s, p) => s + p.reps * (moveById(p.id)?.sec ?? 3) + 10, 0);
}
/** Rough rounds a hunter of any level can expect in 20 minutes (for the preview). */
export const expectedRounds = (picks: Pick[]) => (picks.length ? Math.max(1, Math.round(1200 / (roundSeconds(picks) * ROUND_REST))) : 0);

/** Total reps per move: full rounds plus the partial round (filled in circuit order). */
export function repsDone(b: Baseline): Record<string, number> {
  let left = Math.max(0, b.extraReps);
  const out: Record<string, number> = {};
  for (const p of b.picks) {
    const extra = Math.min(left, p.reps);
    left -= extra;
    out[p.id] = Math.max(0, b.rounds) * p.reps + extra;
  }
  return out;
}

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Gym load factor vs. the reference load for this body weight (0.4 … 1.6). */
export const loadFactor = (m: Move, loadKg: number | undefined, bodyKg: number) =>
  m.loadRef ? clamp((loadKg ?? 0) / (bodyKg * m.loadRef), 0.4, 1.6) : 1;

/** Effective level: a gym move done with a heavy load (≥ 1.25 × reference) counts one level up. */
export const effLevel = (m: Move, p: Pick, bodyKg: number) => Math.min(3, m.level + (m.loadRef && loadFactor(m, p.loadKg, bodyKg) >= 1.25 ? 1 : 0));

export interface BaselineScore { points: number; reps: Record<string, number>; levels: Partial<Record<Pattern, number>>; tier: 'E' | 'D' | 'C' }
export const TIER_POINTS = { D: 120, C: 220 } as const;

/**
 * Score = Σ reps × points-per-rep (× load factor in the gym, × 1.25 on upper-body moves for women).
 * D: ≥ 120 points with a level-2 push and legs move. C: ≥ 220 points with a level-3 push and level-2+ legs and core.
 * Calibration: 10 rounds of 5 push-ups / 12 squats / 10 sit-ups ≈ 224 (C). 7 rounds of table push-ups / squats / crunches ≈ 136 (D).
 */
export function scoreBaseline(b: Baseline, bodyKg: number, sex: 'male' | 'female'): BaselineScore {
  const reps = repsDone(b);
  let points = 0;
  const levels: Partial<Record<Pattern, number>> = {};
  for (const p of b.picks) {
    const m = moveById(p.id);
    if (!m) continue;
    points += reps[p.id] * m.pts * loadFactor(m, p.loadKg, bodyKg) * (m.upper && sex === 'female' ? 1.25 : 1);
    levels[m.pattern] = Math.max(levels[m.pattern] ?? 0, effLevel(m, p, bodyKg));
  }
  points = Math.round(points);
  const lv = (x: Pattern) => levels[x] ?? 0;
  const done = b.rounds > 0 && circuitReady(b.picks);
  const tier = done && points >= TIER_POINTS.C && lv('push') >= 3 && lv('legs') >= 2 && lv('core') >= 2 ? 'C'
    : done && points >= TIER_POINTS.D && lv('push') >= 2 && lv('legs') >= 2 ? 'D' : 'E';
  return { points, reps, levels, tier };
}

/** What the next tier asks for, in plain words. */
export function tierNeeds(tier: 'D' | 'C'): string {
  return tier === 'D'
    ? `${TIER_POINTS.D}+ points, with a level-2 push (table or knee push-ups, chest press) and legs move (air squats, leg press)`
    : `${TIER_POINTS.C}+ points, with floor push-ups or dumbbell bench, plus level-2+ legs and core`;
}

/**
 * Starting step per skill tree from the moves done: ≥ 8 rounds → one step past the move, 4–7 → the move's own step,
 * fewer → one step easier. Trees without a move keep their gentle first step.
 * `below` caps a tree under a step (exclusive).
 */
export function baselineSteps(b: Baseline, steps: (treeOf: string) => { tree: string; ids: string[] } | null, below: Record<string, string> = {}): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of b.picks) {
    const m = moveById(p.id);
    if (!m?.step) continue;
    const t = steps(m.step);
    if (!t) continue;
    const idx = t.ids.indexOf(m.step);
    // `below`: unobserved claims never reach a step a rank requirement checks (e.g. floor push-ups for Rank C).
    const capAt = below[t.tree] ? t.ids.indexOf(below[t.tree]) : -1;
    const top = capAt > 0 ? capAt - 1 : t.ids.length - 1;
    const i = Math.max(0, Math.min(top, b.rounds >= 8 ? idx + 1 : b.rounds >= 4 ? idx : idx - 1));
    if (!(t.tree in out) || t.ids.indexOf(out[t.tree]) < i) out[t.tree] = t.ids[i];
  }
  return out;
}
