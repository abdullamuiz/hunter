import { GATES, RANKS, type GateDef, type Rank } from '@/data';
import type { Rng } from './loot';
import { HOUR_MS, addDays, gameDayStart, weekdayOfKey } from './time';

export type GateStatus = 'open' | 'sealed' | 'cleared' | 'closed' | 'hidden' | 'weekly_done';

const atLeast = (r: Rank, min: Rank) => RANKS.indexOf(r) >= RANKS.indexOf(min);

/** Normal gates open on training days and stay open 48 h. Returns the opening day if a window is open. */
export function gateWindow(todayKey: string, trainingDays: number[]): { openDay: string; closesAt: number } | null {
  for (const back of [0, 1]) {
    const d = addDays(todayKey, -back);
    if (trainingDays.includes(weekdayOfKey(d))) return { openDay: d, closesAt: gameDayStart(d) + 48 * HOUR_MS };
  }
  return null;
}

/** Dungeon Break: a training day's 48 h window passed with no gate cleared in it. */
export function isDungeonBreak(trainingDay: string, clearDays: string[]): boolean {
  return !clearDays.some((d) => d === trainingDay || d === addDays(trainingDay, 1));
}

export interface GateCtx {
  rank: Rank; todayKey: string; trainingDays: number[]; deload: boolean; weekKey: string;
  rewardedToday: string[]; redGateWeek?: string; hasInstanceKey: boolean;
}

export function gateStatus(g: GateDef, c: GateCtx): GateStatus {
  if (g.type === 'instance') {
    if (!c.hasInstanceKey) return 'hidden';
    return g.rank && !atLeast(c.rank, g.rank) ? 'sealed' : 'open';
  }
  if (g.type === 'safeZone') return c.deload ? (c.rewardedToday.includes(g.id) ? 'cleared' : 'open') : 'closed';
  if (g.type === 'double') return 'hidden';
  if (g.type === 'jobChange') return 'open';
  if (g.rank && !atLeast(c.rank, g.rank)) return 'sealed';
  const minRank = GATES.types[g.type]?.minRank;
  if (minRank && !atLeast(c.rank, minRank)) return 'sealed';
  if (c.rewardedToday.includes(g.id)) return 'cleared';
  if (g.type === 'red' && c.redGateWeek === c.weekKey) return 'weekly_done';
  if (c.deload) return 'closed';
  return gateWindow(c.todayKey, c.trainingDays) ? 'open' : 'closed';
}

/** Gate rewards can be collected once per gate per game day. Red/instance values already include ×2. */
export function gateRewards(g: GateDef, gateXpMult: number, goldMult: number): { xp: number; gold: number } {
  return { xp: Math.round(g.xp * gateXpMult), gold: Math.round(g.gold * goldMult) };
}

export const canLeave = (g: GateDef) => g.type !== 'red';
export const canSkipRest = (g: GateDef) => g.type !== 'red';
/** Emergency exit (pain or safety) is always available — guardrail. */
export const canEmergencyExit = (_g: GateDef) => true;

export const DOUBLE_DUNGEON_CHANCE = 0.1;

/** Double Dungeon: C-Rank+, 10% after clearing a normal gate. Never with knee pain ≥ 3 or a joint flag. */
export function rollDoubleDungeon(rng: Rng, g: GateDef, rank: Rank, kneePain: number, jointFlag: boolean): boolean {
  if (g.type !== 'normal' || !atLeast(rank, 'C') || kneePain >= 3 || jointFlag) return false;
  return rng() < DOUBLE_DUNGEON_CHANCE;
}

export const doubleDungeonGate = () => GATES.special.find((g) => g.type === 'double')!;
export const safeZoneGate = () => GATES.special.find((g) => g.type === 'safeZone')!;
export const jobChangeGate = () => GATES.special.find((g) => g.type === 'jobChange')!;
export const findGate = (id: string) => [...GATES.gates, ...GATES.special, ...GATES.instances].find((g) => g.id === id);

export const DOUBLE_DUNGEON_MISSION = { name: 'Plank + slow squats', detail: '60 s plank, then 20 slow squats (3 s down)' };

export function gateHeader(g: GateDef): string {
  if (g.type === 'red') return `RED GATE · ${g.rank}-RANK`;
  if (g.type === 'instance') return `INSTANCE · ${g.rank}-RANK`;
  if (g.type === 'safeZone') return 'SAFE ZONE';
  if (g.type === 'double') return 'DOUBLE DUNGEON';
  if (g.type === 'jobChange') return 'JOB CHANGE';
  return `GATE · ${g.rank}-RANK`;
}
