// Daily Quest session: one timer for the workout (Start → Rest/Resume → Finish), then feedback and an
// easier/harder exercise variant. Targets stay fixed per rank; only the move changes (e.g. incline → floor push-ups).
import type { DailyQuestProgress } from './types';
import type { QuestItem } from './dailyQuest';

export type Feel = 'easy' | 'right' | 'hard' | 'tooHard';
export interface QuestSession {
  startedAt: number;
  state: 'work' | 'rest' | 'done';
  /** When the current work or rest segment began. */
  since: number;
  workMs: number;
  restMs: number;
  rests: number;
  endedAt?: number;
  feel?: Feel;
}
export interface QuestSessionLog { date: string; workMs: number; restMs: number; rests: number; done: boolean; feel: Feel; verdict: Verdict }
export type Verdict = 'tooEasy' | 'right' | 'tooHard';

/** A forgotten timer stops counting after 2 hours in one segment. */
export const SEGMENT_CAP_MS = 2 * 60 * 60 * 1000;
export const REST_GUIDE = '60–90 s';

const seg = (s: QuestSession, now: number) => Math.min(SEGMENT_CAP_MS, Math.max(0, now - s.since));

export const startSession = (now: number): QuestSession => ({ startedAt: now, state: 'work', since: now, workMs: 0, restMs: 0, rests: 0 });

export function toggleRest(s: QuestSession, now: number): QuestSession {
  if (s.state === 'done') return s;
  const d = seg(s, now);
  return s.state === 'work'
    ? { ...s, state: 'rest', since: now, workMs: s.workMs + d, rests: s.rests + 1 }
    : { ...s, state: 'work', since: now, restMs: s.restMs + d };
}

export function endSession(s: QuestSession, now: number): QuestSession {
  if (s.state === 'done') return s;
  const d = seg(s, now);
  return { ...s, state: 'done', since: now, endedAt: now, workMs: s.workMs + (s.state === 'work' ? d : 0), restMs: s.restMs + (s.state === 'rest' ? d : 0) };
}

/** Totals including the running segment. */
export function totals(s: QuestSession, now: number) {
  const d = s.state === 'done' ? 0 : seg(s, now);
  const work = s.workMs + (s.state === 'work' ? d : 0);
  const rest = s.restMs + (s.state === 'rest' ? d : 0);
  return { work, rest, total: work + rest, current: d };
}

/** The strength part of the quest (the walk is usually done on its own). */
const strength = (items: QuestItem[]) => items.filter((i) => i.key !== 'walk' && i.unit !== 'km');

/** A rough "steady pace" for the strength items: 3 s a rep, the hold time, minutes as given, plus 30 s to set up each move. */
export function expectedWorkMs(items: QuestItem[]): number {
  return strength(items).reduce((a, i) => a + (i.unit === 'reps' ? i.target * 3000 : i.unit === 'sec' ? i.target * 1000 : i.unit === 'min' ? i.target * 60000 : 0) + 30000, 0);
}

export function strengthDone(items: QuestItem[], p: DailyQuestProgress): boolean {
  return strength(items).every((i) => p[i.key] >= i.target);
}

export const fmtMin = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export interface Feedback { verdict: Verdict; title: string; lines: string[]; suggest: 'harder' | 'easier' | null }

/** Feedback from the timing, completion and how it felt. `history` = earlier rated sessions, newest last. */
export function feedback(s: QuestSession, items: QuestItem[], p: DailyQuestProgress, feel: Feel, history: QuestSessionLog[]): Feedback {
  const { work, rest, total } = totals(s, s.endedAt ?? s.since);
  const done = strengthDone(items, p);
  const restRatio = total ? rest / total : 0;
  const avgRest = s.rests ? rest / s.rests : 0;
  const exp = expectedWorkMs(items);
  const verdict: Verdict = feel === 'tooHard' || !done || (feel === 'hard' && restRatio > 0.45) ? 'tooHard'
    : feel === 'easy' && restRatio < 0.3 ? 'tooEasy' : 'right';
  const lines: string[] = [`Active ${fmtMin(work)} · rest ${fmtMin(rest)} over ${s.rests} break${s.rests === 1 ? '' : 's'} · total ${fmtMin(total)}.`];
  if (!done) lines.push('Some reps are still open. The quest counts all day: finish them in short sets later.');
  if (exp && done && work < exp * 0.3) lines.push('Very quick for this set: if you did reps outside the timer, start the timer next time so the System can judge your pace.');
  else if (exp && done && work <= exp * 0.85) lines.push('Fast and steady: well under a steady pace for this set.');
  if (exp && work > exp * 1.5) lines.push(`Split the reps into smaller sets (for example 5 × ${Math.max(5, Math.round((items.find((i) => i.unit === 'reps')?.target ?? 25) / 5))}) with short breaks.`);
  if (avgRest > 120000) lines.push(`Your breaks average ${fmtMin(avgRest)}. Aim for ${REST_GUIDE} between sets to keep your heart rate up.`);
  if (s.rests === 0 && work > 8 * 60000) lines.push(`Short breaks of ${REST_GUIDE} keep your form clean for longer.`);
  const prev = [...history].reverse().find((h) => h.done);
  if (prev && done && prev.workMs + prev.restMs > 0) {
    const diff = (prev.workMs + prev.restMs) - total;
    if (Math.abs(diff) >= 30000) lines.push(diff > 0 ? `${fmtMin(diff)} faster than last time.` : `${fmtMin(-diff)} slower than last time: fine on a tired day.`);
  }
  const easyRun = verdict === 'tooEasy' && history.slice(-2).length === 2 && history.slice(-2).every((h) => h.verdict === 'tooEasy');
  let suggest: Feedback['suggest'] = null;
  if (verdict === 'tooHard') {
    suggest = 'easier';
    lines.push('Too much today? The System can swap in easier moves with the same targets. Form first, always.');
  } else if (verdict === 'tooEasy') {
    if (easyRun) { suggest = 'harder'; lines.push('Three easy sessions in a row: you are ready for harder moves with the same targets.'); }
    else lines.push(`Easy is good. ${2 - Math.min(2, history.slice(-2).filter((h) => h.verdict === 'tooEasy').length)} more easy session(s) in a row and the System offers harder moves.`);
  } else lines.push('Right where you should be. Keep this pace and move up through real results.');
  const title = verdict === 'tooEasy' ? 'TOO EASY' : verdict === 'tooHard' ? 'TOO HARD' : 'JUST RIGHT';
  return { verdict, title, lines, suggest };
}

export type LadderKey = 'push' | 'legs' | 'core';
/** Variants per slot, easiest first. Same target unit within each ladder. */
export const LADDERS: Record<string, string[]> = {
  push: ['Wall push-ups', 'Incline push-ups', 'Push-ups', 'Decline push-ups'],
  legs: ['Sit-to-stands', 'Squats', 'Tempo squats (3 s down)', 'Split squats (count both legs)'],
  coreSec: ['Dead bug (slow)', 'Plank / dead bug', 'Plank / hollow hold', 'Long-lever plank'],
  coreReps: ['Crunches', 'Sit-ups', 'Tempo sit-ups (3 s down)'],
};
const ladderFor = (i: QuestItem): string[] | null =>
  i.key === 'push' ? LADDERS.push : i.key === 'legs' ? LADDERS.legs : i.key === 'core' ? (i.unit === 'sec' ? LADDERS.coreSec : LADDERS.coreReps) : null;

export type QuestLevel = Partial<Record<LadderKey, number>>;

/** Apply the hunter's chosen variant offset. Health swaps win (substituted items stay); knee care caps legs at squats. */
export function applyVariants(items: QuestItem[], level: QuestLevel | undefined, opts: { knee?: boolean } = {}): QuestItem[] {
  if (!level) return items;
  return items.map((i) => {
    const off = level[i.key as LadderKey] ?? 0;
    const lad = ladderFor(i);
    if (!off || !lad || i.substituted) return i;
    const at = lad.indexOf(i.label);
    if (at < 0) return i;
    const cap = i.key === 'legs' && opts.knee ? 1 : lad.length - 1;
    const to = Math.max(0, Math.min(cap, at + off));
    if (to === at) return i;
    return { ...i, label: lad[to], substituted: true, reason: to > at ? 'harder variant' : 'easier variant' };
  });
}

/** Move every slot one step (bounded to ±2 from the rank's own move). */
export function shiftLevel(level: QuestLevel | undefined, delta: 1 | -1): QuestLevel {
  const out: QuestLevel = { ...level };
  for (const k of ['push', 'legs', 'core'] as LadderKey[]) out[k] = Math.max(-2, Math.min(2, (out[k] ?? 0) + delta));
  return out;
}

/** Preview of what a shift would change, e.g. ["Incline push-ups → Push-ups"]. */
export function shiftPreview(base: QuestItem[], level: QuestLevel | undefined, delta: 1 | -1, opts: { knee?: boolean } = {}): string[] {
  const a = applyVariants(base, level, opts), b = applyVariants(base, shiftLevel(level, delta), opts);
  return a.flatMap((x, i) => (x.label !== b[i].label ? [`${x.label} → ${b[i].label}`] : []));
}
