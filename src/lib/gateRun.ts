// In-gate session state (pure). Persisted so "Leave gate (progress kept)" can resume.
import type { Mission } from '@/engine/program';

export interface SetLog { reps?: number; seconds?: number }
export interface RunState {
  gateId: string; startedAt: number; missions: Mission[]; finisher?: Mission;
  logs: SetLog[][]; current: number; restUntil?: number;
  warmupDone: boolean; cooldownDone: boolean; finisherDone: boolean;
}

export function newRun(gateId: string, startedAt: number, missions: Mission[], finisher?: Mission): RunState {
  return { gateId, startedAt, missions, finisher, logs: missions.map(() => []), current: 0, warmupDone: false, cooldownDone: false, finisherDone: !finisher };
}

export const missionDone = (r: RunState, i: number) => r.logs[i].length >= r.missions[i].sets;
export const allSetsDone = (r: RunState) => r.missions.every((_, i) => missionDone(r, i));
export const totalSets = (r: RunState) => r.missions.reduce((a, m) => a + m.sets, 0);
export const loggedSets = (r: RunState) => r.logs.reduce((a, l) => a + l.length, 0);

function nextOpen(r: RunState, from: number): number {
  for (let k = 0; k < r.missions.length; k++) {
    const i = (from + k) % r.missions.length;
    if (!missionDone(r, i)) return i;
  }
  return from;
}

/** Log a set on the current mission and start the rest countdown (no rest after the very last set). */
export function logSet(r: RunState, value: number, now: number): RunState {
  const m = r.missions[r.current];
  if (!m || missionDone(r, r.current)) return r;
  const entry: SetLog = m.unit === 'seconds' ? { seconds: value } : { reps: value };
  const logs = r.logs.map((l, i) => (i === r.current ? [...l, entry] : l));
  const next: RunState = { ...r, logs };
  const done = allSetsDone(next);
  return { ...next, current: missionDone(next, r.current) ? nextOpen(next, r.current) : r.current, restUntil: done ? undefined : now + m.restSec * 1000 };
}

export const isResting = (r: RunState, now: number) => r.restUntil !== undefined && now < r.restUntil;
export const restLeft = (r: RunState, now: number) => (r.restUntil === undefined ? 0 : Math.max(0, r.restUntil - now));
export const skipRest = (r: RunState): RunState => ({ ...r, restUntil: undefined });
export const selectMission = (r: RunState, i: number): RunState => (i >= 0 && i < r.missions.length ? { ...r, current: i } : r);

/** Walking finisher: brisk walk ≈ 0.1 km per minute (6 km/h); stair rounds add no distance. */
export function finisherKm(r: RunState): number {
  const f = r.finisher;
  if (!f || !r.finisherDone || f.unit !== 'minutes') return 0;
  return Math.round(f.target * 0.1 * 10) / 10;
}

export const canClear = (r: RunState) => allSetsDone(r);
