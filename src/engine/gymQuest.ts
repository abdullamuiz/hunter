// Gym mode for the Daily Quest: the hunter picks the machine and free-weight moves they already do (their routine),
// and the quest counts reps across those moves. Targets stay fixed per rank (daily_quest.json → gymRanks).
// The walk is the same as the home set; a treadmill counts, and the indoor swap still works.
import { DAILY_QUEST, type Rank } from '@/data';
import { MOVES, moveBlock, type BodyCtx, type Move } from './baseline';
import { dqSetRank, questItems, type QuestFlags, type QuestItem } from './dailyQuest';

export type TrainMode = 'home' | 'gym';
/** Gym quest slots. `push` is shown as Upper body: push and pull moves both count. */
export type GymSlot = 'push' | 'legs' | 'core';
export interface GymRoutine { push: string[]; legs: string[]; core: string[] }
export interface Training { mode: TrainMode; routine?: GymRoutine }

export const GYM_SLOTS: { id: GymSlot; label: string; hint: string }[] = [
  { id: 'push', label: 'Upper body', hint: 'Presses, rows and pulldowns' },
  { id: 'legs', label: 'Legs', hint: 'Presses, squats, hip work' },
  { id: 'core', label: 'Core', hint: 'Anti-rotation, crunches, raises' },
];
export const MAX_PER_SLOT = 3;

const Q = (m: Omit<Move, 'tags' | 'mode' | 'reps' | 'sec' | 'pts'> & { tags?: Move['tags'] }): Move =>
  ({ tags: [], mode: 'gym', reps: 10, sec: 3, pts: 1, ...m });

/** Common gym moves beyond the baseline circuit list, so most routines fit. Same safety tags as the baseline. */
const ROUTINE_ONLY: Move[] = [
  Q({ id: 'shoulder_press', pattern: 'push', level: 2, upper: true, name: 'Shoulder press machine', how: 'Handles at shoulder height, press overhead without arching the lower back.' }),
  Q({ id: 'incline_db_press', pattern: 'push', level: 3, upper: true, tags: ['bench'], name: 'Incline dumbbell press', how: 'Bench at about 30°, press the dumbbells up over the upper chest, lower slowly.' }),
  Q({ id: 'assisted_pullup', pattern: 'extra', level: 2, upper: true, name: 'Assisted pull-up machine', how: 'Kneel or stand on the pad, pull your chin over the bar, lower all the way.' }),
  Q({ id: 'db_row', pattern: 'extra', level: 2, upper: true, name: 'One-arm dumbbell row', how: 'One hand and knee on a bench, pull the dumbbell to your hip, lower slowly. Count both arms.' }),
  Q({ id: 'leg_curl', pattern: 'legs', level: 1, name: 'Leg curl machine', how: 'Pads above the heels, curl the heels towards you, return slowly.' }),
  Q({ id: 'hip_thrust', pattern: 'legs', level: 2, tags: ['bench'], name: 'Hip thrust / glute bridge machine', how: 'Upper back on the pad, drive the hips up to a straight line, squeeze, lower slowly.' }),
  Q({ id: 'back_squat', pattern: 'legs', level: 3, tags: ['deepKnee'], name: 'Barbell or Smith squat', how: 'Bar on the upper back, sit down between the heels to at least chair height, stand tall.' }),
  Q({ id: 'woodchop', pattern: 'core', level: 1, name: 'Cable woodchop', how: 'Side-on to a cable, rotate through the upper body with straight arms, control the return. Count both sides.' }),
  Q({ id: 'hanging_knee_raise', pattern: 'core', level: 3, tags: ['hipFlex'], name: 'Hanging or captain’s-chair knee raise', how: 'Support on the forearms, lift the knees to hip height without swinging, lower slowly.' }),
];

/** Every move a gym routine can use (the baseline's gym moves, minus the bike, plus the routine-only list). */
export const GYM_MOVES: Move[] = [...MOVES.filter((m) => m.mode === 'gym' && m.id !== 'bike'), ...ROUTINE_ONLY];
export const gymMove = (id: string) => GYM_MOVES.find((m) => m.id === id);

export function slotOf(m: Move): GymSlot | null {
  if (m.pattern === 'push' || (m.pattern === 'extra' && m.upper)) return 'push';
  if (m.pattern === 'legs' || m.pattern === 'core') return m.pattern;
  return null;
}

/** Moves offered for a slot, with the reason a move is held back for this body (null = safe). */
export function slotMoves(slot: GymSlot, c: BodyCtx): { move: Move; block: string | null }[] {
  return GYM_MOVES.filter((m) => slotOf(m) === slot).map((move) => ({ move, block: moveBlock(move, c) }));
}

export const emptyRoutine = (): GymRoutine => ({ push: [], legs: [], core: [] });

/** A routine drives the quest once every slot has 1–3 known moves. */
export function routineReady(r: GymRoutine | undefined): r is GymRoutine {
  return !!r && GYM_SLOTS.every(({ id }) => r[id].length > 0 && r[id].length <= MAX_PER_SLOT && r[id].every((x) => !!gymMove(x)));
}

/** Drop moves that are now held back (a new health flag), so the quest never names an unsafe move. */
export function safeRoutine(r: GymRoutine, c: BodyCtx): GymRoutine {
  const keep = (ids: string[]) => ids.filter((id) => { const m = gymMove(id); return !!m && !moveBlock(m, c); });
  return { push: keep(r.push), legs: keep(r.legs), core: keep(r.core) };
}

/** Prefill a routine from the gym moves picked for the baseline circuit. */
export function routineFromPicks(ids: string[]): GymRoutine {
  const r = emptyRoutine();
  for (const id of ids) {
    const m = gymMove(id);
    const slot = m && slotOf(m);
    if (slot && r[slot].length < MAX_PER_SLOT && !r[slot].includes(id)) r[slot].push(id);
  }
  return r;
}

const names = (ids: string[]) => {
  const n = ids.map((id) => gymMove(id)?.name ?? id);
  return n.length > 2 ? `${n.slice(0, 2).join(', ')} +${n.length - 2}` : n.join(', ');
};

/** Today's gym set: the rank's fixed rep targets on the hunter's own moves, with the same guardrail care as home. */
export function gymItems(rank: Rank, r: GymRoutine, f: QuestFlags): QuestItem[] {
  const t = DAILY_QUEST.gymRanks[dqSetRank(rank)];
  const walk = questItems(rank, f).find((i) => i.key === 'walk')!;
  const slot = (id: GymSlot, prefix: string): QuestItem => ({ key: id, label: `${prefix}: ${names(r[id])}`, target: t[id], unit: 'reps', substituted: false });
  const legs = f.kneePain >= 4 || f.jointHotSwollen
    ? { ...slot('legs', 'Legs'), label: 'Leg curls or glute bridges', substituted: true, reason: 'knee care' }
    : slot('legs', 'Legs');
  const nerve = f.thighTingling14Max > 2 && r.core.some((id) => gymMove(id)?.tags.includes('hipFlex'));
  const core = nerve ? { ...slot('core', 'Core'), label: 'Pallof press or woodchops', substituted: true, reason: 'thigh-nerve care' } : slot('core', 'Core');
  return [slot('push', 'Upper body'), core, legs, walk];
}
