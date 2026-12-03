import { PROFILE_SEED } from '@/data';
import { addDays, weekKeyOfDay, weekdayOfKey } from './time';
import { emptyCounters, type GameState, type Profile, type Settings } from './types';

/** Program week 1 starts the first Saturday on/after onboarding. */
export function programStartFor(dayKey: string): string {
  const wd = weekdayOfKey(dayKey);
  return addDays(dayKey, (6 - wd + 7) % 7);
}

export function initialGame(dayKey: string): GameState {
  return {
    id: 'game', level: 1, xp: 0, totalXp: 0, gold: 0,
    rank: 'E', rankHistory: [{ rank: 'E', date: dayKey }],
    statPoints: 0, focus: { STR: 0, AGI: 0, VIT: 0, INT: 0, SEN: 0 },
    streak: 0, bestStreak: 0, shields: 1,
    bossIndex: 0, defeatedBosses: [], defeatedSideBosses: [],
    hiddenQuestDiscovered: false,
    programStartDate: programStartFor(dayKey), phase: 1,
    dqRankSCompleted: 0, skillsAchieved: [], monthsAtS: 0,
    counters: emptyCounters(), prs: {}, titles: [],
    weeklyXp: { weekKey: weekKeyOfDay(dayKey), xp: 0, gates: 0, quests: 0 },
    lastRolloverDay: dayKey,
    gatesUnlocked: false, cleanRun: { count: 0 }, menuRun: 0,
  };
}

/** A blank profile: no real person's data. Numbers are 0 until the hunter enters their own in onboarding. */
export function seedProfile(nowIso: string): Profile {
  const p = PROFILE_SEED.profile;
  return {
    id: 'me', hunterName: p.hunterName, age: p.age, sex: p.sex, heightCm: p.heightCm,
    startWeightKg: p.startWeightKg, goalWeightKg: p.goalWeightKg, startWaistCm: p.startWaistCm,
    goalType: 'lose', activityFactor: p.activityFactor, frame: p.frame, equipment: [...p.equipment],
    healthFlags: { gout: false, knee: false, nerve: false, other: '' },
    why: '', badEnding: '', onboardingDone: false, createdAt: nowIso, shareJourney: false,
  };
}

export function seedSettings(): Settings {
  const s = PROFILE_SEED.settings;
  return {
    id: 'settings', trainingDays: [...s.trainingDays], trainingTime: s.trainingTime,
    eatWindow: { ...s.eatWindow }, cutoff: s.cutoff, phoneOff: s.phoneOff,
    hydroTargetTraining: s.hydroTargetTrainingCups, hydroTargetRest: s.hydroTargetRestCups,
    hydroReminderEveryMin: s.hydroReminderEveryMin, hydroReminderWindow: { ...s.hydroReminderWindow },
    notifications: false,
  };
}
