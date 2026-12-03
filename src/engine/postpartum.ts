// Postpartum recovery: a gentle 28-day rebuild after childbirth, from the owner's plan (docs/POSTPARTUM.md).
// Safety first (health guardrails override game rules):
// - No program before 6 weeks after a vaginal birth or 8 weeks after a C-section, and never without the hunter
//   confirming a doctor's or midwife's clearance. Until then: gentle walks and breathing only.
// - Every session is 30 minutes or less. Up to 3 sessions a day, and at most ONE of them is a strength workout;
//   the others are walks or mobility (CDC: 150 min/week of moderate activity; strength 2+ days/week).
// - Pelvic symptoms or a wide, soft midline hold the plan at Week 2 intensity and suggest a pelvic floor physio.
// - Under 5 hours of broken sleep: one set fewer on every exercise.
import type { DqKey, DqUnit } from '@/data';
import type { QuestItem } from './dailyQuest';
import { addDays, diffDays } from './time';

export type Delivery = 'vaginal' | 'csection';
export type PpTrack = 'home' | 'gym';
export type Gap = 'lt2' | '2to25' | 'gt25';
export type PelvicSymptom = 'leaking' | 'heaviness' | 'pain' | 'jointPain' | 'doming';

export const PELVIC_SYMPTOMS: { id: PelvicSymptom; label: string }[] = [
  { id: 'leaking', label: 'Leaking urine, wind or stool when coughing, sneezing, laughing or lifting' },
  { id: 'heaviness', label: 'Heaviness, dragging or a bulge feeling in the vagina' },
  { id: 'pain', label: 'Pain with a tampon, an exam or intimacy' },
  { id: 'jointPain', label: 'Sharp pain at the front of the pelvis, tailbone or low back when walking or rolling in bed' },
  { id: 'doming', label: 'Doming or coning down the middle of the belly when sitting up' },
];

/** The custom postpartum baseline: self-checks first, gentle capacity tests only once cleared. */
export interface PpCheck {
  gap: Gap; tension: 'firm' | 'soft'; symptoms: PelvicSymptom[];
  /** Comfortable walking minutes right now. */
  walkMin: number;
  /** Cleared only: controlled glute bridges in a minute, knee side plank hold (s/side), single-leg balance (s/side). */
  bridges?: number; sidePlankSec?: number; balanceSec?: number;
  date?: string;
}

export interface Postpartum {
  deliveredOn: string; delivery: Delivery;
  /** The hunter confirmed a doctor or midwife cleared her for exercise. */
  cleared: boolean; clearedOn?: string;
  breastfeeding: boolean;
  /** She read and accepted the safety rules (stop signs, clearance). */
  ack?: boolean;
  /** Sessions she wants per day (each ≤ 30 min). */
  sessionsPerDay: 1 | 2 | 3;
  track: PpTrack;
  check?: PpCheck;
  programStart?: string;
  graduated?: string;
  gradTests?: { date: string; passed: boolean }[];
  /** Sessions ticked off per game day (kept for 14 days). */
  done?: Record<string, string[]>;
}

export const SESSION_CAP_MIN = 30;
export const MAX_SESSIONS = 3;
export const PROGRAM_DAYS = 28;
export const minWeeks = (d: Delivery) => (d === 'csection' ? 8 : 6);

/** Delivery date from "months since delivery" (decimal months, e.g. 1.5). */
export function deliveredFromMonths(today: string, months: number): string {
  return addDays(today, -Math.round(Math.max(0, months) * 30.44));
}
export const weeksSince = (p: Pick<Postpartum, 'deliveredOn'>, today: string) => Math.max(0, diffDays(today, p.deliveredOn)) / 7;
export const monthsSince = (p: Pick<Postpartum, 'deliveredOn'>, today: string) => Math.round((Math.max(0, diffDays(today, p.deliveredOn)) / 30.44) * 10) / 10;

export type PpStatus = 'early' | 'awaiting' | 'check' | 'active' | 'graduated';

/** early: too soon after birth · awaiting: no clearance yet · check: cleared, baseline not done · active: in the 28 days. */
export function ppStatus(p: Postpartum, today: string): PpStatus {
  if (p.graduated) return 'graduated';
  if (weeksSince(p, today) < minWeeks(p.delivery)) return 'early';
  if (!p.cleared) return 'awaiting';
  if (!p.programStart || !p.check || p.check.bridges === undefined) return 'check';
  return 'active';
}

export const needsPhysio = (c: PpCheck | undefined) => !!c && (c.symptoms.length > 0 || c.gap === 'gt25');
/** Symptoms or a wide, soft midline keep the plan at Week 1–2 intensity. */
export const holdAtWeek2 = (c: PpCheck | undefined) => !!c && (c.symptoms.length > 0 || (c.gap === 'gt25' && c.tension === 'soft'));

/** Strong, symptom-free and 12+ weeks out: start at Week 2. Everyone else starts at Week 1. */
export function startWeek(c: PpCheck, weeksPp: number): 1 | 2 {
  return !holdAtWeek2(c) && weeksPp >= 12 && (c.bridges ?? 0) >= 15 && (c.sidePlankSec ?? 0) >= 20 && (c.balanceSec ?? 0) >= 20 ? 2 : 1;
}

export const programDay = (p: Postpartum, today: string) => (p.programStart ? diffDays(today, p.programStart) + 1 : 0);
export function programWeek(p: Postpartum, today: string): 1 | 2 | 3 | 4 {
  const w = Math.min(4, Math.max(1, Math.ceil(programDay(p, today) / 7)));
  return (holdAtWeek2(p.check) ? Math.min(2, w) : w) as 1 | 2 | 3 | 4;
}

export type DayType = 'A' | 'B' | 'C' | 'D' | 'walk' | 'liss' | 'rest' | 'grad';
/** The 28-day calendar (Week × Day 1–7). */
export const CALENDAR: DayType[][] = [
  ['A', 'walk', 'B', 'rest', 'C', 'walk', 'rest'],
  ['A', 'B', 'walk', 'C', 'D', 'walk', 'rest'],
  ['A', 'B', 'liss', 'C', 'D', 'walk', 'rest'],
  ['A', 'B', 'liss', 'C', 'D', 'grad', 'rest'],
];

export function dayType(p: Postpartum, today: string): DayType {
  const d = programDay(p, today);
  if (d < 1) return 'rest';
  const dow = (d - 1) % 7;
  const t = CALENDAR[programWeek(p, today) - 1][dow];
  // A held plan never reaches the graduation test; after day 28 the last week repeats until she passes.
  return t === 'grad' && holdAtWeek2(p.check) ? 'walk' : t;
}

export interface Exercise { name: string; sets: number; reps: string; restSec: number; workSec?: number; perSide?: boolean; cue: string }
const ex = (name: string, sets: number, reps: string, restSec: number, cue: string, o: Partial<Exercise> = {}): Exercise => ({ name, sets, reps, restSec, cue, ...o });

export const WORKOUT_NAMES: Record<'A' | 'B' | 'C' | 'D', string> = {
  A: 'Lower body & pelvic floor', B: 'Upper body & posture', C: 'Deep core & low-impact cardio', D: 'Full-body functional',
};

export const WORKOUTS: Record<PpTrack, Record<'A' | 'B' | 'C' | 'D', Exercise[]>> = {
  home: {
    A: [
      ex('360° rib breathing + pelvic tilts', 2, '8 breaths', 30, 'Breathe into the sides of your ribs; breathe out, gently lift the pelvic floor and tilt.'),
      ex('Banded glute bridges', 3, '12–15', 45, 'Breathe out, press knees out, lift hips to a straight line, pause 2 s.'),
      ex('Box squats to a chair', 3, '10–12', 60, 'Hips back first, tap the seat, breathe out to stand.'),
      ex('Side-lying clamshells', 3, '12–15', 30, 'Heels together, top hip stacked, lift the knee and pause.', { perSide: true }),
      ex('Standing banded kickbacks', 2, '12', 30, 'Hold a chair, soft standing knee, press back with the glute.', { perSide: true }),
    ],
    B: [
      ex('Open-book rotations', 2, '6', 30, 'Knees stacked, sweep the top arm open, eyes follow the hand.', { perSide: true }),
      ex('Incline wall or counter push-ups', 3, '8–12', 60, 'Body in a line, elbows at 45°, no belly doming.'),
      ex('Supported one-arm row', 3, '10–12', 45, 'Hand on a chair, pull to the hip pocket, lower for 3 s.', { perSide: true }),
      ex('Band pull-aparts', 3, '15', 45, 'Ribs down, squeeze the shoulder blades, no shrug.'),
      ex('Half-kneeling overhead press', 3, '8–10', 60, 'Squeeze the down-knee glute, press up, ribs stay down.', { perSide: true }),
    ],
    C: [
      ex('Heel slides', 3, '40 s', 20, 'Breathe out, slide one heel away, back stays quiet.', { workSec: 40 }),
      ex('Bird-dog', 3, '40 s', 20, 'Opposite arm and leg, hold 3 s, hips level.', { workSec: 40 }),
      ex('Dead bug heel taps', 3, '40 s', 20, 'Low back gently down, tap one heel, belly stays flat.', { workSec: 40 }),
      ex('March with overhead reach', 3, '40 s', 20, 'Knee up, opposite arm up, no leaning back.', { workSec: 40 }),
      ex('Knee side plank', 3, '20 s', 20, 'Elbow under shoulder, lift hips, breathe steadily.', { workSec: 20, perSide: true }),
    ],
    D: [
      ex('Dumbbell Romanian deadlift', 3, '10–12', 60, 'Soft knees, hips back, flat back, squeeze up.'),
      ex('Reverse lunges', 3, '8–10', 60, 'Step back, both knees bend, push up through the front heel.', { perSide: true }),
      ex('Bear hover', 3, '3–5 breaths', 45, 'Knees 2–3 cm off the mat, belly does not sag.'),
      ex('Band Pallof press', 3, '10', 45, 'Press out, resist the twist, hold 2 s.', { perSide: true }),
      ex('Suitcase carry', 3, '30 s', 45, 'One weight, stand tall, no leaning, walk slowly.', { workSec: 30, perSide: true }),
    ],
  },
  gym: {
    A: [
      ex('Cat-cow with breathing', 2, '8 cycles', 30, 'Breathe in to lift the chest, breathe out to round.'),
      ex('Leg press, feet high', 3, '12', 60, 'Low back on the pad, knees to 90°, breathe out to press.'),
      ex('Kettlebell deadlift from a step', 3, '10–12', 60, 'Hinge with a flat back, breathe out and stand tall.'),
      ex('Seated hamstring curl', 3, '12', 45, 'Knee lined up with the pivot, curl, 3 s back.'),
      ex('Cable pull-through', 3, '12–15', 45, 'Hinge back to a stretch, drive hips forward.'),
    ],
    B: [
      ex('Cable face pulls', 3, '15', 45, 'Rope to the forehead, elbows high, goalpost finish.'),
      ex('Lat pulldown', 3, '10–12', 60, 'Shoulders down, bar to the collarbone, slow up.'),
      ex('Incline dumbbell press (30°)', 3, '10–12', 60, 'Elbows at 45°, breathe out to press, 3 s down.'),
      ex('Chest-supported row', 3, '12', 60, 'Pad on the breastbone, elbows past the ribs.'),
      ex('Rope triceps pushdown', 2, '12–15', 45, 'Elbows pinned, spread the rope at the bottom.'),
    ],
    C: [
      ex('Kneeling cable Pallof press', 3, '10', 45, 'Tall kneeling, press out, resist the pull.', { perSide: true }),
      ex('Stability-ball dead bug', 3, '8', 45, 'Press hand and knee into the ball, reach the others away.', { perSide: true }),
      ex('Incline bench bird-dog', 3, '8', 45, 'Hands on the bench, reach and hold 3 s.', { perSide: true }),
      ex('Incline walk or bike', 1, '10 min', 0, 'Talk-in-full-sentences pace.', { workSec: 600 }),
    ],
    D: [
      ex('Goblet squat to bench', 3, '10', 60, 'Sit back between the knees, chest up.'),
      ex('Single-arm cable row, split stance', 3, '10–12', 45, 'Pull to the hip, shoulders level.', { perSide: true }),
      ex('Half-kneeling landmine press', 3, '10', 60, 'Glute on, press up and forward, ribs down.', { perSide: true }),
      ex('Low step-ups', 3, '8–10', 60, 'Whole foot on the step, 3 s down.', { perSide: true }),
      ex('Farmer’s walk', 3, '40 m', 60, 'Tall, shoulders down, short steps.', { workSec: 40 }),
    ],
  },
};

/** Swap guide: if this happens, do that instead (regress) — or progress once it feels easy. */
export const SWAPS: { when: string; from: string; to: string }[] = [
  { when: 'Doming or coning on floor core', from: 'Dead bug heel taps', to: 'Heel slides with the foot on the floor' },
  { when: 'Pelvic heaviness on all fours', from: 'Bear hover', to: 'Incline wall plank, hands at chest height' },
  { when: 'Pain at the front of the pelvis in lunges', from: 'Lunges or step-ups', to: 'Box squats or glute bridges (both feet)' },
  { when: 'Sore wrists on all fours', from: 'Bird-dog', to: 'Forearms on a bench or sofa cushion' },
  { when: 'Pulling at a C-section scar overhead', from: 'Overhead press', to: 'Landmine press (angled forward) or lateral raises' },
  { when: 'No coning and easy by Week 3', from: 'Dead bug heel taps', to: 'Dead bug with opposite arm reach and straight leg' },
  { when: 'Strong glutes by Week 4', from: 'Glute bridges', to: 'Single-leg glute bridges, 8–10 per side' },
];

const WARMUP_MIN = 3;
/** Minutes for a list of exercises: work per set (≈3 s/rep, 40 s per side for reps) plus rest, plus a 3-minute warm-up. */
export function sessionMinutes(list: Exercise[]): number {
  const sec = list.reduce((a, e) => {
    const work = e.workSec ?? 40;
    return a + e.sets * (work * (e.perSide ? 2 : 1) + e.restSec);
  }, 0);
  return Math.ceil(sec / 60) + WARMUP_MIN;
}

/** Week 1 uses the fewest sets; short sleep drops a set; then sets come off the biggest moves until it fits 30 min. */
export function fitWorkout(list: Exercise[], week: number, shortSleep: boolean): Exercise[] {
  let out = list.map((e) => ({ ...e, sets: Math.max(1, e.sets - (week === 1 && e.sets > 2 ? 1 : 0) - (shortSleep && e.sets > 1 ? 1 : 0)) }));
  while (sessionMinutes(out) > SESSION_CAP_MIN) {
    const i = out.reduce((best, e, j) => (e.sets > out[best].sets ? j : best), 0);
    if (out[i].sets <= 1) break;
    out = out.map((e, j) => (j === i ? { ...e, sets: e.sets - 1 } : e));
  }
  return out;
}

export type SessionKind = 'workout' | 'walk' | 'mobility' | 'breathing' | 'grad';
export interface PpSession { id: string; kind: SessionKind; title: string; minutes: number; exercises?: Exercise[] }

export const MOBILITY: string[] = [
  'Child’s pose with rib and pelvic floor breathing · 60 s',
  'Thread the needle · 30 s per side',
  'Half-kneeling hip flexor and side reach · 45 s per side',
  'Doorway chest stretch · 45 s',
  'Happy baby, pelvic floor relaxing · 45 s',
];
export const BREATHING: string[] = [
  'Lie or sit comfortably, hands on your lower ribs',
  'Breathe in through the nose for 4: ribs widen, belly and pelvic floor soften',
  'Breathe out for 5: gently lift the pelvic floor, like picking up a blueberry',
  '10 slow breaths, rest, repeat',
];

const cap = (m: number) => Math.min(SESSION_CAP_MIN, Math.round(m));
/** Gentle walk before clearance: 10 minutes, +2 a week from birth, never more than 30. */
const earlyWalk = (weeks: number) => cap(10 + Math.max(0, Math.floor(weeks)) * 2);
const WALK_BY_WEEK = [15, 20, 20, 20];

/**
 * Today's sessions, at most `sessionsPerDay` (≤ 3), each ≤ 30 minutes, with at most one strength workout.
 * Before clearance there is no workout at all: breathing and gentle walks only.
 */
export function dayPlan(p: Postpartum, today: string, shortSleep = false): PpSession[] {
  const n = shortSleep ? 1 : Math.min(MAX_SESSIONS, Math.max(1, p.sessionsPerDay));
  const st = ppStatus(p, today);
  const walk = (id: string, m: number, title = 'Gentle walk'): PpSession => ({ id, kind: 'walk', title, minutes: cap(m) });
  const mob: PpSession = { id: 'mobility', kind: 'mobility', title: '5-minute mobility', minutes: 5 };
  const breath: PpSession = { id: 'breathing', kind: 'breathing', title: 'Breathing & pelvic floor', minutes: 5 };
  if (st === 'early' || st === 'awaiting' || st === 'check') {
    const w = earlyWalk(weeksSince(p, today));
    return [walk('walk1', w), breath, walk('walk2', w, 'Second gentle walk')].slice(0, n);
  }
  if (st === 'graduated') return [];
  const week = programWeek(p, today);
  const t = dayType(p, today);
  let main: PpSession;
  if (t === 'A' || t === 'B' || t === 'C' || t === 'D') {
    const list = fitWorkout(WORKOUTS[p.track][t], week, shortSleep);
    main = { id: `workout-${t}`, kind: 'workout', title: `Day ${t}: ${WORKOUT_NAMES[t]}`, minutes: sessionMinutes(list), exercises: list };
  } else if (t === 'grad') main = { id: 'grad', kind: 'grad', title: 'Graduation test + mobility', minutes: 20 };
  else if (t === 'liss') main = walk('liss', 25, 'Low-impact cardio (brisk walk, bike or swim)');
  else if (t === 'walk') main = walk('walk1', WALK_BY_WEEK[week - 1], 'Walk + mobility');
  else main = { ...mob, title: 'Rest day: 5-minute mobility' };
  const extras: PpSession[] = main.kind === 'walk' ? [mob, walk('walk2', 15, 'Easy walk')] : main.kind === 'mobility' ? [walk('walk1', 15, 'Easy walk'), breath] : [walk('walk2', 15, 'Easy walk'), mob];
  return [main, ...extras].slice(0, n);
}

/** The five return-to-impact checks on Day 27–28. All must pass with no leaking, heaviness, pain or doming. */
export const GRAD_TESTS: string[] = [
  'Stand on one foot for 30 s per side, no hip drop or wobble',
  '20 slow single-leg calf raises per side',
  '10 single-leg glute bridges per side, hips level',
  'Knee side plank 30 s per side (or full side plank 20 s), breathing smoothly',
  '10 small, light hops in place with no leaking, pressure or pain',
];

export const gradDue = (p: Postpartum, today: string) => ppStatus(p, today) === 'active' && programDay(p, today) >= 27 && !holdAtWeek2(p.check);

/** Pass all five: graduate to the normal plan. Miss any: repeat Weeks 3–4 (the program restarts at Day 15). */
export function applyGrad(p: Postpartum, today: string, passed: boolean): Postpartum {
  const gradTests = [...(p.gradTests ?? []), { date: today, passed }];
  return passed ? { ...p, gradTests, graduated: today } : { ...p, gradTests, programStart: addDays(today, -14) };
}

/** Save the baseline; once cleared and the capacity tests are in, the 28 days start (Week 2 for a strong start). */
export function applyCheck(p: Postpartum, c: PpCheck, today: string): Postpartum {
  const check = { ...c, date: today };
  const ready = p.cleared && weeksSince(p, today) >= minWeeks(p.delivery) && c.bridges !== undefined;
  if (!ready) return { ...p, check };
  const wk = startWeek(check, weeksSince(p, today));
  return { ...p, check, programStart: p.programStart ?? addDays(today, wk === 2 ? -7 : 0) };
}

export function markSession(p: Postpartum, today: string, id: string): Postpartum {
  const keep = Object.fromEntries(Object.entries(p.done ?? {}).filter(([d]) => diffDays(today, d) < 14));
  const list = keep[today] ?? [];
  return { ...p, done: { ...keep, [today]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] } };
}

const item = (key: DqKey, label: string, target: number, unit: DqUnit): QuestItem => ({ key, label, target, unit, substituted: true, reason: 'recovery' });

/** Daily Quest during recovery: fixed per program week (a health guardrail overrides the rank set). */
export function recoveryItems(p: Postpartum | undefined, today: string, pregnant: boolean): QuestItem[] {
  const st = p ? ppStatus(p, today) : 'early';
  if (pregnant || st === 'early' || st === 'awaiting' || st === 'check') {
    const w = p ? earlyWalk(weeksSince(p, today)) : 15;
    return [
      item('push', 'Posture: shoulder rolls & chin tucks', 2, 'min'),
      item('core', 'Breathing & pelvic floor', 5, 'min'),
      item('legs', 'Ankle circles & gentle stretches', 3, 'min'),
      item('walk', 'Gentle walk', w, 'min'),
    ];
  }
  const wk = programWeek(p!, today) - 1;
  return [
    item('push', 'Wall or counter push-ups', [16, 24, 30, 36][wk], 'reps'),
    item('core', 'Dead bug heel taps or bird-dog', [60, 90, 120, 150][wk], 'sec'),
    item('legs', 'Glute bridges', [24, 30, 36, 40][wk], 'reps'),
    item('walk', 'Walk', WALK_BY_WEEK[wk], 'min'),
  ];
}

/** Breastfeeding uses ~400 kcal a day: the deficit is small and the floor is 1,800 kcal. */
export function ppCalories(maint: number, goal: 'lose' | 'recomp', breastfeeding: boolean): number {
  if (!breastfeeding) return goal === 'lose' ? Math.max(1500, maint - 400) : maint;
  return Math.round(Math.max(1800, maint + 400 - (goal === 'lose' ? 300 : 0)) / 10) * 10;
}

export const newPostpartum = (today: string, months: number, delivery: Delivery = 'vaginal'): Postpartum => ({
  deliveredOn: deliveredFromMonths(today, months), delivery, cleared: false, breastfeeding: false, sessionsPerDay: 1, track: 'home',
});
