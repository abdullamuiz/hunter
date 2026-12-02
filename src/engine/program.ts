import { EXERCISES, PROGRAM, findStep, findTemplate, findTree, type DayTemplate, type ExerciseStep, type Phase, type Slot } from '@/data';
import { diffDays } from './time';
import type { Equipment, SkillProgress } from './types';

export function programWeek(todayKey: string, startKey: string): number {
  const d = diffDays(todayKey, startKey);
  return d < 0 ? 0 : Math.floor(d / 7) + 1;
}

export const isDeloadWeek = (week: number) => week > 0 && week % PROGRAM.deloadEvery === 0;

/** Calendar phase for a week (deload weeks belong to the phase before them). Week 0 = pre-program → phase 1. */
export function calendarPhase(week: number): Phase {
  const w = Math.max(1, week);
  let found = PROGRAM.phases[0];
  for (const p of PROGRAM.phases) if (w >= p.weeks[0]) found = p;
  return found;
}

export const phaseById = (id: number): Phase => PROGRAM.phases.find((p) => p.id === id) ?? PROGRAM.phases[0];

/** Job Change is due when the calendar has moved past the unlocked phase's last week. */
export function jobChangeDue(week: number, unlockedPhase: number): boolean {
  const p = phaseById(unlockedPhase);
  return unlockedPhase < PROGRAM.phases.length && week > p.weeks[1];
}

/** Track of a tree with variants: 'bar' if a pull-up or park bar is available. */
export function trackFor(equipment: Equipment[]): 'bar' | 'no_bar' {
  return equipment.includes('pullup_bar') || equipment.includes('park_bar') ? 'bar' : 'no_bar';
}

export function treeSteps(treeId: string, equipment: Equipment[]): ExerciseStep[] {
  const t = findTree(treeId);
  if (!t) return [];
  if (!t.variants) return t.steps;
  const ids = t.variants[trackFor(equipment)];
  return ids.map((id) => t.steps.find((s) => s.id === id)!).filter(Boolean);
}

const hasEquipment = (s: ExerciseStep, eq: Equipment[]) => s.requires.length === 0 || s.requires.some((r) => eq.includes(r as Equipment));

export function defaultSkillProgress(equipment: Equipment[]): SkillProgress[] {
  return EXERCISES.trees.map((t) => {
    const steps = treeSteps(t.id, equipment);
    const first = steps.find((s) => hasEquipment(s, equipment)) ?? steps[0];
    return { treeId: t.id, track: t.variants ? trackFor(equipment) : undefined, currentStepId: first.id, mastered: [], unlockHits: 0 };
  });
}

export interface GuardCtx { kneePain: number; jointHotSwollen: boolean; phase: number; nerveFlag: boolean; runningLocked: boolean }

const LEG_TREES = ['squat', 'hinge'];

/** Resolve the step to prescribe: equipment fallback, knee regressions, meralgia caution in Phase 1, G6. */
export function prescribedStep(treeId: string, currentId: string, eq: Equipment[], g: GuardCtx): ExerciseStep | undefined {
  const steps = treeSteps(treeId, eq);
  let i = steps.findIndex((s) => s.id === currentId);
  if (i < 0) i = 0;
  if (LEG_TREES.includes(treeId) && g.kneePain >= 4) i = Math.max(0, i - 1);
  const ok = (s: ExerciseStep) =>
    hasEquipment(s, eq) &&
    !(g.nerveFlag && g.phase === 1 && s.meralgiaCaution) &&
    !(treeId === 'cardio' && g.runningLocked && /run/.test(s.id));
  for (let k = i; k >= 0; k--) if (ok(steps[k])) return steps[k];
  return steps.find(ok);
}

export interface Mission {
  slotIndex: number; treeId: string; stepId: string; name: string; sets: number; restSec: number;
  prescription: string; unit: 'reps' | 'seconds' | 'minutes' | 'rounds' | 'km'; target: number; caution?: string;
}

function targetOf(step: ExerciseStep | undefined): { unit: Mission['unit']; target: number } {
  if (!step?.unlock) return { unit: 'reps', target: 8 };
  if (typeof step.unlock.seconds === 'number') return { unit: 'seconds', target: step.unlock.seconds };
  if (typeof step.unlock.reps === 'number') return { unit: 'reps', target: Math.max(5, Math.round(step.unlock.reps * 0.6)) };
  return { unit: 'reps', target: 8 };
}

export interface FillOpts { skills: SkillProgress[]; equipment: Equipment[]; guard: GuardCtx; strFocus: number; agiFocus: number; deload: boolean }

/** Fill a day template with the user's current steps (equipment + guardrails), STR focus adds sets to push/pull. */
export function fillTemplate(tpl: DayTemplate, o: FillOpts): { missions: Mission[]; finisher?: Mission; notes: string[] } {
  const notes: string[] = [];
  const missions: Mission[] = [];
  const extraSets = Math.min(2, Math.floor(o.strFocus / 3));
  tpl.slots.forEach((slot: Slot, slotIndex) => {
    if (slot.fixed) {
      missions.push({
        slotIndex, treeId: 'fixed', stepId: slot.fixed.toLowerCase().replace(/\W+/g, '_'), name: slot.fixed, sets: 1, restSec: 60,
        prescription: slot.totalReps ? `${slot.totalReps} total` : `${slot.km} km`, unit: slot.km ? 'km' : 'reps', target: slot.totalReps ?? slot.km ?? 0,
      });
      return;
    }
    const tree = slot.tree!;
    if (o.guard.jointHotSwollen && tree === 'squat') {
      notes.push('Joint flag: squat mission swapped for seated mobility today.');
      missions.push({ slotIndex, treeId: 'mobility', stepId: 'seated_mobility', name: 'Seated mobility', sets: 1, restSec: 0, prescription: '10 min', unit: 'minutes', target: 10 });
      return;
    }
    const cur = o.skills.find((s) => s.treeId === tree)?.currentStepId ?? treeSteps(tree, o.equipment)[0]?.id;
    const step = slot.step ? findStep(slot.step) : prescribedStep(tree, cur ?? '', o.equipment, o.guard);
    if (!step) return;
    let sets = slot.sets ?? 2;
    if ((tree === 'push' || tree === 'pull') && !o.deload) sets += extraSets;
    if (o.deload) sets = PROGRAM.deloadTemplate.setsOverride ?? 2;
    if (slot.rounds || slot.minutes) {
      missions.push({
        slotIndex, treeId: tree, stepId: step.id, name: step.name, sets: 1, restSec: 0, prescription: step.prescription,
        unit: slot.rounds ? 'rounds' : 'minutes', target: slot.rounds ?? slot.minutes ?? 0,
      });
      return;
    }
    const t = targetOf(step);
    missions.push({
      slotIndex, treeId: tree, stepId: step.id, name: step.name, sets, restSec: slot.restSec ?? 60, prescription: step.prescription,
      unit: t.unit, target: o.deload ? Math.max(3, t.target - 3) : t.target, caution: step.meralgiaCaution ? 'Thigh-nerve caution' : undefined,
    });
  });
  let finisher: Mission | undefined;
  if (tpl.finisher) {
    const f = tpl.finisher;
    const step = prescribedStep('cardio', f.step ?? 'walk_zone2', o.equipment, o.guard) ?? findStep('walk_zone2');
    const minutes = (f.minutes ?? 0) + 5 * Math.floor(o.agiFocus / 3);
    finisher = {
      slotIndex: -1, treeId: 'cardio', stepId: step!.id, name: step!.name, sets: 1, restSec: 0, prescription: step!.prescription,
      unit: f.rounds ? 'rounds' : 'minutes', target: f.rounds ?? minutes,
    };
  }
  return { missions, finisher, notes };
}

/** Template for a gate: deload weeks reuse the phase's first template with 2 sets. */
export function templateFor(templateId: string | null, phase: number): DayTemplate | undefined {
  if (templateId === 'deload_fullbody') return phaseById(phase).dayTemplates[0];
  return templateId ? findTemplate(templateId) : undefined;
}

/** Evolve when the unlock target is hit in 2 separate sessions. */
export function registerSession(
  sp: SkillProgress, best: { sets: number; reps?: number; seconds?: number }, eq: Equipment[],
): { progress: SkillProgress; evolveReady: boolean } {
  const step = findStep(sp.currentStepId);
  const u = step?.unlock;
  if (!u) return { progress: sp, evolveReady: false };
  const hit = best.sets >= (u.sets ?? 1) && (u.reps === undefined || (best.reps ?? 0) >= u.reps) && (u.seconds === undefined || (best.seconds ?? 0) >= u.seconds);
  const unlockHits = hit ? sp.unlockHits + 1 : sp.unlockHits;
  const steps = treeSteps(sp.treeId, eq);
  const hasNext = steps.findIndex((s) => s.id === sp.currentStepId) < steps.length - 1;
  return { progress: { ...sp, unlockHits }, evolveReady: unlockHits >= 2 && hasNext };
}

export function evolve(sp: SkillProgress, eq: Equipment[]): SkillProgress {
  const steps = treeSteps(sp.treeId, eq);
  const i = steps.findIndex((s) => s.id === sp.currentStepId);
  const next = steps[i + 1];
  if (!next) return sp;
  return { ...sp, currentStepId: next.id, mastered: [...sp.mastered, sp.currentStepId], unlockHits: 0 };
}

/** Base-stat tests: one benchmark exercise per tree (onboarding + Job Change re-test). */
export const BASE_TESTS: Record<string, { step: string; barStep?: string; unit: 'reps' | 'seconds'; label: string }> = {
  push: { step: 'incline_pushup_high', unit: 'reps', label: 'Max incline push-ups (hands on a table)' },
  pull: { step: 'table_row_bent', barStep: 'dead_hang', unit: 'reps', label: 'Max table rows (knees bent) — or dead hang seconds with a bar' },
  squat: { step: 'bw_squat', unit: 'reps', label: 'Max bodyweight squats (pain ≤ 2/10)' },
  hinge: { step: 'glute_bridge', unit: 'reps', label: 'Max glute bridges' },
  core: { step: 'forearm_plank', unit: 'seconds', label: 'Forearm plank hold (seconds)' },
};

/**
 * Starting step from a benchmark: ≥ unlock target → the next step; ≥ half → the benchmark step; else one step easier.
 * Phase 1 is about form, so the test never jumps more than one step past the benchmark.
 */
export function startingStep(treeId: string, value: number, eq: Equipment[]): string {
  const steps = treeSteps(treeId, eq);
  if (!steps.length) return '';
  const test = BASE_TESTS[treeId];
  if (!test) return steps[0].id;
  const id = trackFor(eq) === 'bar' && test.barStep ? test.barStep : test.step;
  const idx = Math.max(0, steps.findIndex((s) => s.id === id));
  const u = steps[idx].unlock;
  const target = u?.seconds ?? u?.reps ?? 10;
  let i = value >= target ? idx + 1 : value >= target / 2 ? idx : idx - 1;
  i = Math.max(0, Math.min(steps.length - 1, i));
  return steps[i].id;
}
