import { EXERCISES, RANKS, SYSTEM, type Rank, type RankDef } from '@/data';
import type { GoalType } from './types';

/** Journey fractions per rank (MULTIPLAYER.md §3). */
export const JOURNEY_P: Partial<Record<Rank, number>> = { D: 0.15, C: 0.33, B: 0.55, A: 0.78, S: 1 };

export interface Journey { startWeightKg: number; goalWeightKg: number; startWaistCm: number; goalWaistCm: number; goalType: GoalType }

export const defaultGoalWaist = (heightCm: number) => Math.round(heightCm * 0.5 * 10) / 10;
const r1 = (x: number) => Math.round(x * 10) / 10;

export function weightThreshold(rank: Rank, j: Journey): number | null {
  const p = JOURNEY_P[rank];
  if (p === undefined) return null;
  return r1(j.startWeightKg - p * (j.startWeightKg - j.goalWeightKg));
}

export function waistThreshold(rank: Rank, j: Journey): number | null {
  const p = JOURNEY_P[rank];
  if (p === undefined || rank === 'D') return null;
  return r1(j.startWaistCm - p * (j.startWaistCm - j.goalWaistCm));
}

export function journeyPct(avgKg: number | null, j: Journey): number {
  if (avgKg === null || j.startWeightKg === j.goalWeightKg) return 0;
  return Math.max(0, Math.min(1, (j.startWeightKg - avgKg) / (j.startWeightKg - j.goalWeightKg)));
}

export interface RankInputs {
  onboarding: boolean;
  avg7: number | null;
  waist: number | null;
  vfl: number | null;
  streak: number;
  bestStreak: number;
  phaseCompleted: number; // highest phase completed
  stepByTree: Record<string, string>; // current step per tree
  skillsAchieved: string[];
  dqRankSCompleted: number;
  monthsAtS: number;
  secondSkill: boolean;
  continuousRunKm: number;
}

export function stepIndex(treeId: string, stepId: string): number {
  return EXERCISES.trees.find((t) => t.id === treeId)?.steps.findIndex((s) => s.id === stepId) ?? -1;
}

const stepAtLeast = (tree: string, current: string | undefined, req: string) =>
  current !== undefined && stepIndex(tree, current) >= stepIndex(tree, req);

/** weightBased: a weight target; body: any body-measure target (weight or waist), hidden during pregnancy and recovery. */
export interface ReqStatus { label: string; met: boolean; progress: string; weightBased?: boolean; body?: boolean }

const stepName = (id: string) => EXERCISES.trees.flatMap((t) => t.steps).find((s) => s.id === id)?.name ?? id;
const SKILL_LABEL: Record<string, string> = {
  hollow_hold_30s: 'Hollow hold 30 s', frog_stand_15s: 'Frog stand 15 s', chair_lsit_10s: 'Chair L-sit 10 s',
};

export function requirementStatus(def: RankDef, i: RankInputs, j: Journey): ReqStatus[] {
  const q = def.req;
  const out: ReqStatus[] = [];
  const recomp = j.goalType === 'recomp';
  const fmt = (v: number | null, u: string) => (v === null ? '—' : `${v.toFixed(1)} ${u}`);
  if (q.onboarding) out.push({ label: 'Finish the Awakening', met: i.onboarding, progress: i.onboarding ? 'done' : 'pending' });
  if (q.avgWeightMax !== undefined && !recomp) {
    const t = weightThreshold(def.id, j)!;
    out.push({ label: `7-day avg ≤ ${t} kg`, met: i.avg7 !== null && i.avg7 <= t, progress: fmt(i.avg7, 'kg'), weightBased: true, body: true });
  }
  if (q.streakMin !== undefined) out.push({ label: `${q.streakMin}-day streak`, met: i.streak >= q.streakMin, progress: `${i.streak}/${q.streakMin}` });
  if (q.phaseComplete !== undefined)
    out.push({ label: `Phase ${q.phaseComplete} complete`, met: i.phaseCompleted >= q.phaseComplete, progress: `phase ${i.phaseCompleted}` });
  if (q.waistMax !== undefined) {
    const t = waistThreshold(def.id, j)!;
    out.push({ label: `Waist ≤ ${t} cm`, met: i.waist !== null && i.waist <= t, progress: fmt(i.waist, 'cm'), body: true });
  }
  if (q.waistMaxOrVfl) {
    const t = waistThreshold(def.id, j)!;
    const vfl = q.waistMaxOrVfl[1];
    const met = (i.waist !== null && i.waist <= t) || (i.vfl !== null && i.vfl <= vfl);
    out.push({ label: `Waist ≤ ${t} cm or scan VFL ≤ ${vfl}`, met, progress: fmt(i.waist, 'cm'), body: true });
  }
  if (q.pushStepAtLeast)
    out.push({ label: `Push tree at ${stepName(q.pushStepAtLeast)}`, met: stepAtLeast('push', i.stepByTree.push, q.pushStepAtLeast), progress: stepName(i.stepByTree.push ?? '') });
  if (q.squatStepAtLeast)
    out.push({ label: `Squat tree at ${stepName(q.squatStepAtLeast)}`, met: stepAtLeast('squat', i.stepByTree.squat, q.squatStepAtLeast), progress: stepName(i.stepByTree.squat ?? '') });
  if (q.bestStreakMin !== undefined)
    out.push({ label: `${q.bestStreakMin}-day streak once`, met: i.bestStreak >= q.bestStreakMin, progress: `best ${i.bestStreak}` });
  if (q.skill) out.push({ label: SKILL_LABEL[q.skill] ?? q.skill, met: i.skillsAchieved.includes(q.skill), progress: '' });
  if (q.skillAny)
    out.push({ label: q.skillAny.map((s) => SKILL_LABEL[s] ?? s).join(' or '), met: q.skillAny.some((s) => i.skillsAchieved.includes(s)), progress: '' });
  if (q.dailyQuestRankSCompleted !== undefined)
    out.push({ label: 'S Daily Quest completed once', met: i.dqRankSCompleted >= q.dailyQuestRankSCompleted, progress: `${i.dqRankSCompleted}` });
  if (q.holdSMonths !== undefined)
    out.push({ label: `Hold S for ${q.holdSMonths} months`, met: i.monthsAtS >= q.holdSMonths, progress: `${i.monthsAtS} mo` });
  if (q.secondSkill) out.push({ label: 'A second display skill', met: i.secondSkill, progress: '' });
  if (q.continuousRunKm !== undefined)
    out.push({ label: `${q.continuousRunKm} km continuous run`, met: i.continuousRunKm >= q.continuousRunKm, progress: `${i.continuousRunKm} km` });
  return out;
}

export const rankDef = (r: Rank): RankDef => SYSTEM.ranks.find((x) => x.id === r)!;
export const nextRank = (r: Rank): Rank | null => RANKS[RANKS.indexOf(r) + 1] ?? null;

/** Climb as far as real results allow. A rank once earned is never removed. */
export function evaluateRank(current: Rank, i: RankInputs, j: Journey): Rank {
  let r = current;
  for (;;) {
    const n = nextRank(r);
    if (!n) return r;
    if (!requirementStatus(rankDef(n), i, j).every((s) => s.met)) return r;
    r = n;
  }
}

export function rankDisplay(r: Rank): string {
  return SYSTEM.identity.rankDisplay[r] ?? r;
}

export function hunterTitle(r: Rank): string {
  return SYSTEM.identity.titleFormat.replace('{rank}', rankDisplay(r));
}

/** Regain vs the best average seen → reassessment warning (never demotion). */
export function regainWarning(avg7: number | null, bestAvg: number | null): boolean {
  return avg7 !== null && bestAvg !== null && avg7 - bestAvg >= 1.5;
}
