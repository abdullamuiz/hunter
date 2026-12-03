import { escapeAllowance, escapesLeft, isQuestDay, menuRuleOn, questDaysOf } from '@/engine/commitment';
import { applyVariants } from '@/engine/questSession';
// Derived values computed from store state via engine functions only.
import { withSwap } from '@/engine/indoorSwap';
import { gymItems, routineReady, safeRoutine, type GymRoutine, type TrainMode } from '@/engine/gymQuest';
import { bmi } from '@/engine/physique';
import { RANKS } from '@/data';
import { activeBuffs, gateXpMult, goldMult, xpMult, type BuffContext } from '@/engine/buffs';
import { latestWaist, prevWeekAvg, sevenDayAvg, avgOver } from '@/engine/bosses';
import { buildFor } from '@/engine/physique';
import { questItems, type QuestFlags } from '@/engine/dailyQuest';
import { ppCalories, ppStatus, recoveryItems } from '@/engine/postpartum';
import { goalCalories, maintenance } from '@/engine/nutrition';
import { fastHours } from '@/engine/fasting';
import { evaluateGuardrails, fastLossActive, jointLockActive, runningUnlocked, type Guardrail } from '@/engine/guardrails';
import { cupTarget } from '@/engine/hydration';
import { calendarPhase, isDeloadWeek, programWeek } from '@/engine/program';
import { defaultGoalWaist, type Journey, type RankInputs } from '@/engine/ranks';
import { addDays, gameDayKey, localMinutes, weekKeyOfDay } from '@/engine/time';
import type { BodyEntry, DayLog, Fast, GameState, JournalEntry, Profile, Settings, SkillProgress } from '@/engine/types';

export interface Snapshot {
  profile: Profile; settings: Settings; game: GameState; today: DayLog; body: BodyEntry[]; journals: JournalEntry[];
  activeFast?: Fast; skills: SkillProgress[]; jointFlagDays: string[]; supplements: string[]; recentDays: DayLog[]; now: number;
}

export const todayKey = (s: Pick<Snapshot, 'now'>) => gameDayKey(s.now);

export function journey(p: Profile): Journey {
  return {
    startWeightKg: p.startWeightKg, goalWeightKg: p.goalWeightKg, startWaistCm: p.startWaistCm,
    goalWaistCm: p.goalWaistCm ?? defaultGoalWaist(p.heightCm), goalType: p.goalType,
  };
}

export function avgs(s: Pick<Snapshot, 'body' | 'now'>) {
  const t = todayKey(s);
  return { avg7: sevenDayAvg(s.body, t), prev: prevWeekAvg(s.body, t), prev2: avgOver(s.body, addDays(t, -14), 7) };
}

export function recentJournal(s: Pick<Snapshot, 'journals' | 'now'>, days: number): JournalEntry[] {
  const from = addDays(todayKey(s), -(days - 1));
  return s.journals.filter((j) => j.date >= from).sort((a, b) => a.date.localeCompare(b.date));
}

export function kneePainNow(s: Pick<Snapshot, 'journals' | 'now'>): number {
  const r = recentJournal(s, 3);
  return r.length ? r[r.length - 1].kneePain : 0;
}

export const kneeMax14 = (s: Pick<Snapshot, 'journals' | 'now'>) => Math.max(0, ...recentJournal(s, 14).map((j) => j.kneePain));
export const tingling14Max = (s: Pick<Snapshot, 'journals' | 'now'>) => Math.max(0, ...recentJournal(s, 14).map((j) => j.thighTingling));

export function jointActive(s: Pick<Snapshot, 'jointFlagDays' | 'today' | 'now'>): boolean {
  return s.today.jointHotSwollen || jointLockActive(s.jointFlagDays, todayKey(s));
}

export function g1Active(s: Pick<Snapshot, 'body' | 'now'>): boolean {
  const a = avgs(s);
  return fastLossActive(a.avg7, a.prev, a.prev2);
}

export function isRunningUnlocked(s: Snapshot): boolean {
  return runningUnlocked(avgs(s).avg7, s.profile.startWeightKg, s.profile.goalWeightKg, kneeMax14(s), s.game.phase);
}

export function questFlags(s: Snapshot): QuestFlags {
  return { kneePain: kneePainNow(s), thighTingling14Max: tingling14Max(s), runningLocked: !isRunningUnlocked(s), jointHotSwollen: jointActive(s) };
}

/** Gym only with a complete routine; a gym hunter can mark a single day as a home day. */
/** The gym routine with any move a newer health flag holds back removed; undefined if it no longer fills every slot. */
export function activeRoutine(s: Pick<Snapshot, 'profile' | 'body' | 'today'>): GymRoutine | undefined {
  const p = s.profile;
  if (inRecovery(p, s.today.date)) return undefined;
  if (p.training?.mode !== 'gym' || !p.training.routine) return undefined;
  const kg = [...s.body].reverse().find((r) => r.weightKg)?.weightKg ?? p.startWeightKg;
  const r = safeRoutine(p.training.routine, { bmi: bmi(kg, p.heightCm), age: p.age, flags: p.healthFlags, equipment: p.equipment });
  return routineReady(r) ? r : undefined;
}

export function questWhere(s: Pick<Snapshot, 'profile' | 'today' | 'body'>): TrainMode {
  return activeRoutine(s) ? s.today.dailyQuest.where ?? 'gym' : 'home';
}

/** Today's set before the indoor swap: home or gym set for the rank, with guardrail swaps. */
export function baseDqItems(s: Snapshot) {
  if (inRecovery(s.profile, todayKey(s))) return recoveryItems(s.profile.postpartum, todayKey(s), s.profile.survey?.lifeStage === 'pregnant');
  const r = questWhere(s) === 'gym' ? activeRoutine(s) : undefined;
  if (r) return gymItems(s.game.rank, r, questFlags(s));
  return applyVariants(questItems(s.game.rank, questFlags(s)), s.profile.questLevel, { knee: !!s.profile.healthFlags.knee || kneePainNow(s) >= 3 });
}

/** The rank's own home set before the hunter's easier/harder choice (for previews). */
export const rankDqItems = (s: Snapshot) => questItems(s.game.rank, questFlags(s));

/** Today's quest items: rank set (home or gym), guardrail swaps, then the hunter's own indoor swap for the walk. */
export const dqItems = (s: Snapshot) => (inRecovery(s.profile, todayKey(s)) ? baseDqItems(s) : withSwap(baseDqItems(s), s.today.dailyQuest.walkSwap));

export function todayCupTarget(s: Pick<Snapshot, 'settings' | 'today' | 'game' | 'body' | 'now'>): number {
  return cupTarget({
    trainingDay: s.today.trainingDay, targetTraining: s.settings.hydroTargetTraining, targetRest: s.settings.hydroTargetRest,
    g1Active: g1Active(s), vitFocus: s.game.focus.VIT,
  });
}

export function buffCtx(s: Pick<Snapshot, 'game' | 'today' | 'activeFast' | 'now'>): BuffContext {
  return {
    hydrated: s.today.hydratedBuff, streak: s.game.streak, rank: s.game.rank, penaltyActive: s.today.penalty.active, marks: s.game.marks?.count ?? 0,
    fastHours: s.activeFast && !s.activeFast.endedAt ? fastHours(s.activeFast, s.now) : 0,
  };
}

export const mults = (s: Pick<Snapshot, 'game' | 'today' | 'activeFast' | 'now'>) => {
  const c = buffCtx(s);
  return { xp: xpMult(c), gateXp: gateXpMult(c), gold: goldMult(c), buffs: activeBuffs(c) };
};

export function programInfo(s: Pick<Snapshot, 'game' | 'now'>) {
  const week = programWeek(todayKey(s), s.game.programStartDate);
  return { week, deload: isDeloadWeek(week), calendarPhase: calendarPhase(week).id, phase: s.game.phase };
}

export function guardrails(s: Snapshot): Guardrail[] {
  const t = todayKey(s);
  const a = avgs(s);
  const last7 = s.recentDays.filter((d) => d.date > addDays(t, -7) && d.date < t).map((d) => d.mealTags);
  const j3 = recentJournal(s, 3);
  return evaluateGuardrails({
    flags: s.profile.healthFlags, avgNow: a.avg7, avgPrev: a.prev, avgPrev2: a.prev2,
    cups: s.today.cups, cupTarget: todayCupTarget(s), nowLocalMin: localMinutes(s.now),
    mealTagsLast7: [...last7, s.today.mealTags], todayMealTags: s.today.mealTags,
    kneePain: kneePainNow(s), jointLockActive: jointActive(s), tinglingLast3: j3.map((j) => j.thighTingling),
    lightsOutLast3: j3.map((j) => j.lightsOut), supplements: s.supplements,
    fastHours: s.activeFast && !s.activeFast.endedAt ? fastHours(s.activeFast, s.now) : 0,
  });
}

export function rankInputs(s: Snapshot): RankInputs {
  const a = avgs(s);
  const scans = s.body.filter((b) => b.scan?.vfl !== undefined);
  return {
    onboarding: s.profile.onboardingDone, avg7: a.avg7, waist: latestWaist(s.body)?.cm ?? null,
    vfl: scans.length ? scans[scans.length - 1].scan!.vfl! : null, streak: s.game.streak, bestStreak: s.game.bestStreak,
    phaseCompleted: s.game.phase - 1, stepByTree: Object.fromEntries(s.skills.map((k) => [k.treeId, k.currentStepId])),
    skillsAchieved: s.game.skillsAchieved, dqRankSCompleted: s.game.dqRankSCompleted, monthsAtS: s.game.monthsAtS,
    secondSkill: s.game.skillsAchieved.filter((x) => x !== 'hollow_hold_30s').length >= 2,
    continuousRunKm: s.game.prs.continuous_run?.reps ?? 0,
  };
}

export const rankIndex = (s: Pick<Snapshot, 'game'>) => RANKS.indexOf(s.game.rank);
export const weekKeyNow = (s: Pick<Snapshot, 'now'>) => weekKeyOfDay(todayKey(s));

/** The hunter's body now: 7-day average weight (else latest, else start) shaped at the current rank. */
export function currentForm(s: Pick<Snapshot, 'body' | 'now' | 'profile' | 'game'>) {
  const latest = [...s.body].filter((b) => b.weightKg).sort((a, b) => b.date.localeCompare(a.date))[0];
  const kg = avgs(s).avg7 ?? latest?.weightKg ?? s.profile.startWeightKg;
  const scan = [...s.body].filter((b) => b.scan?.bodyFatPct).sort((a, b) => b.date.localeCompare(a.date))[0];
  return {
    kg: Math.round(kg * 10) / 10,
    build: buildFor(kg, s.profile.heightCm, s.game.rank),
    waistCm: latestWaist(s.body)?.cm ?? s.profile.startWaistCm,
    scanBodyFat: scan?.scan?.bodyFatPct ?? null,
  };
}

/** Pregnancy, or postpartum until she graduates the 28-day program: gentle Daily Quest, gentle Penalty Zone, no Gates. */
export function inRecovery(p: Pick<Snapshot['profile'], 'survey' | 'postpartum'>, today: string): boolean {
  if (p.survey?.lifeStage === 'pregnant') return true;
  return p.survey?.lifeStage === 'postpartum' && !!p.postpartum && ppStatus(p.postpartum, today) !== 'graduated';
}

/** Daily calories: the goal's target, adjusted while breastfeeding (small deficit, 1,800 floor). */
export function kcalTarget(p: Snapshot['profile'], kg: number): number {
  const base = goalCalories(p.goalType, kg, p.heightCm, p.age, p.sex, p.activityFactor);
  if (p.survey?.lifeStage !== 'postpartum' || !p.postpartum?.breastfeeding) return base;
  return ppCalories(maintenance(kg, p.heightCm, p.age, p.sex, p.activityFactor), p.goalType, true);
}

/** Committed quest days and this week's Penalty Escape Shields. */
export function commitmentInfo(s: Pick<Snapshot, 'settings' | 'game' | 'now' | 'profile'>) {
  const days = questDaysOf(s.settings);
  const allowance = escapeAllowance(days.length);
  return { days, allowance, left: escapesLeft(s.game.escapes, weekKeyNow(s), allowance), questToday: isQuestDay(days, todayKey(s)) };
}

/** The menu rule (4 off-plan days → Penalty Zone) is off for pregnancy, postpartum, breastfeeding and food-sensitive flags. */
export function menuRuleFor(p: Pick<Profile, 'survey' | 'healthFlags'>): boolean {
  return menuRuleOn({ lifeStage: p.survey?.lifeStage, eatingHistory: p.healthFlags.eatingHistory, diabetes: p.healthFlags.diabetes, pregnancy: p.healthFlags.pregnancy });
}
