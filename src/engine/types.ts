import type { QuestLevel, QuestSession } from './questSession';
import type { Marks } from './marks';
import type { SurveyAnswers } from './survey';
import type { Postpartum } from './postpartum';
import type { PlacementState } from './placement';
import type { RankCheckState } from './rankCheck';
import type { TrainMode, Training } from './gymQuest';
import type { CleanRun, EscapeState, MissRecord } from './commitment';
// Domain state shared by engine, db and stores (see docs/DATA_MODEL.md).
import type { AttrId, Equipment, Rank } from '@/data';

export type { AttrId, Equipment, Rank };
export type GoalType = 'lose' | 'recomp';

export interface HealthFlags {
  gout: boolean; knee: boolean; nerve: boolean; other: string;
  /** Pre-exercise screening (PAR-Q+ style). Optional so older saved profiles stay valid. */
  heart?: boolean; chestPain?: boolean; dizziness?: boolean; bloodPressure?: boolean; diabetes?: boolean;
  asthma?: boolean; back?: boolean; shoulder?: boolean; pregnancy?: boolean; eatingHistory?: boolean; medication?: boolean;
}

export interface Profile {
  id: 'me';
  hunterName: string;
  age: number;
  sex: 'male' | 'female';
  heightCm: number;
  startWeightKg: number;
  goalWeightKg: number;
  startWaistCm: number;
  /** Optional tape measures for the body-fat estimate (US Navy method). */
  startNeckCm?: number;
  startHipCm?: number;
  goalWaistCm?: number;
  goalType: GoalType;
  activityFactor: number;
  frame: 'V' | 'H' | 'A';
  equipment: Equipment[];
  healthFlags: HealthFlags;
  why: string;
  badEnding: string;
  onboardingDone: boolean;
  createdAt: string;
  shareJourney?: boolean;
  /** Public handle shown as @username (lowercase letters, numbers, _ and .). */
  username?: string;
  /** Optional uploaded profile picture (small JPEG data URL). Stays on this device; friends see the hunter portrait. */
  avatarPhoto?: string;
  /** Home (bodyweight) or gym Daily Quest, and the gym routine. Missing = home. */
  training?: Training;
  /** Onboarding survey answers (private). Missing on profiles made before the survey. */
  /** Easier/harder Daily Quest moves the hunter chose (targets unchanged). */
  questLevel?: QuestLevel;
  survey?: SurveyAnswers;
  /** Postpartum recovery program (private). */
  postpartum?: Postpartum;
}

export interface Settings {
  id: 'settings';
  trainingDays: number[]; // 0 = Sunday … 6 = Saturday
  trainingTime: string;
  eatWindow: { start: string; end: string };
  cutoff: string;
  phoneOff: string;
  hydroTargetTraining: number;
  hydroTargetRest: number;
  hydroReminderEveryMin: number;
  hydroReminderWindow: { start: string; end: string };
  notifications: boolean;
  /** Committed Daily Quest days (0 = Sunday). Missing = every day. Other days are rest days. */
  questDays?: number[];
}

export interface Counters {
  gates: number; km: number; hydroDays: number; journals: number; cleanFasts: number;
  lightsOutNights: number; nutritionDays: number; dailyQuests: number; penaltiesSurvived: number;
  pushPullEvolutions: number; strengthEvolutions: number;
}

export interface GameState {
  id: 'game';
  level: number; xp: number; totalXp: number; gold: number;
  rank: Rank; rankHistory: { rank: Rank; date: string }[];
  statPoints: number; focus: Record<AttrId, number>;
  streak: number; bestStreak: number; shields: number;
  lastMissDay?: string;
  lastRestPassWeek?: string;
  bossIndex: number; defeatedBosses: { id: string; date: string }[]; defeatedSideBosses: string[];
  hiddenQuestDiscovered: boolean; lastHiddenQuestWeek?: string;
  programStartDate: string;
  phase: number; jobChangeRetryAfter?: string;
  dqRankSCompleted: number;
  skillsAchieved: string[]; // e.g. hollow_hold_30s
  monthsAtS: number; sReachedOn?: string;
  counters: Counters;
  prs: Record<string, { reps?: number; seconds?: number; date: string }>;
  titles: string[]; activeTitle?: string;
  weeklyXp: { weekKey: string; xp: number; gates: number; quests: number };
  lastRolloverDay: string;
  redGateWeek?: string;
  /** Penalty Marks (unsurvived Penalty Zones) and the sealed-gold vault. */
  marks?: Marks;
  /** Placement Trial: a fit hunter can be placed at D or C after 7 observed days. */
  placement?: PlacementState;
  /** The 12-weekly Rank Check (missing = first one due 12 weeks after the program start). */
  rankCheck?: RankCheckState;
  /** Penalty Escape Shields spent this week. */
  escapes?: EscapeState;
  /** The miss behind today's Penalty Zone, so an escape can turn it into a rest day. */
  lastMiss?: MissRecord;
  /** Days in a row with every committed quest day kept (gate unlock). */
  cleanRun?: CleanRun;
  /** Gates earned (14 kept days + 1,500 XP). Missing on older saves: see gatesOpen(). */
  gatesUnlocked?: boolean;
  /** Off-plan days in a row (menu-deviation rule). */
  menuRun?: number;
}

import type { WalkSwap } from './indoorSwap';

export interface DailyQuestProgress {
  push: number; core: number; legs: number; walk: number;
  claimed: boolean; excused: boolean; substitutions: string[];
  /** Walk swapped for indoor work today (the walk counter then counts minutes). */
  walkSwap?: WalkSwap;
  /** Where today's quest is done (gym hunters can take a home day). Missing = the profile's training mode. */
  where?: TrainMode;
  /** Today's timed quest session (engine/questSession.ts). */
  session?: QuestSession;
}

export interface PenaltyState {
  active: boolean; startedAt?: number; done: boolean; mode: 'walk' | 'mobility';
  /** Why it opened: a missed quest day (default) or 4 off-plan days in a row. */
  reason?: 'quest' | 'menu';
  /** Escaped with a Penalty Escape Shield (counts as rest, no rewards). */
  escaped?: boolean;
}

export interface DayLog {
  date: string;
  dailyQuest: DailyQuestProgress;
  penalty: PenaltyState;
  /** Optional Penalty Quest started to clear a pending mark (does not lock the Daily Quest). */
  markQuest?: PenaltyState;
  cups: number;
  trainingDay: boolean;
  ticks: Record<string, boolean>;
  hydratedBuff: boolean;
  jointHotSwollen: boolean;
  mealTags: string[];
  xpAwarded: Record<string, number>;
  hiddenQuestDone?: boolean;
  gatesRewarded: string[];
  /** Meals planned for this game day (Meal Plan). */
  meals?: PlannedMeal[];
  /** "I ate only what I planned today" was claimed. */
  onPlan?: boolean;
  /** Honest log: "I ate off plan today" (never punished by itself). */
  offPlan?: boolean;
}

/** A dish the hunter built from the food list. */
export interface Dish { id: string; name: string; foods: string[]; treat?: boolean; createdAt: string; eatenCount: number }

/** A dish placed on today's plan. Foods are copied so later dish edits don't rewrite history. */
export interface PlannedMeal { id: string; dishId: string; name: string; foods: string[]; treat?: boolean; reward?: boolean; plannedAt: number; eatenAt?: number }

export interface Fast {
  id?: number;
  startedAt: number;
  endedAt?: number;
  cupsDuring: number;
  stagesAwarded: number[];
  endedBy?: 'break' | 'sos' | 'late_food';
  inWindowBonus: boolean;
  clean: boolean;
}

export interface Habit { id: string; streakDays: number; risen: boolean; risenAt?: string; missedInRow: number }

export interface BodyEntry {
  id?: number; date: string; weightKg?: number; waistCm?: number; neckCm?: number; hipCm?: number;
  scan?: { bodyFatPct?: number; vfl?: number; smmKg?: number };
}

export interface JournalEntry {
  date: string; energy: number; mood: number; kneePain: number; thighTingling: number;
  win: string; tomorrow: string; lightsOut?: string; claudeReply?: string;
}

export interface SessionLog {
  id?: number; date: string; gateId: string; startedAt: number; finishedAt?: number;
  missions: { exerciseId: string; sets: { reps?: number; seconds?: number }[] }[];
  rewarded: boolean; emergencyExit?: boolean;
}

export interface SkillProgress { treeId: string; track?: 'bar' | 'no_bar'; currentStepId: string; mastered: string[]; unlockHits: number }

export interface InventoryItem { id?: number; itemId: string; name: string; boughtAt: string; usedAt?: string; realLifeClaimedAt?: string; real?: boolean }
export interface CustomReward { id: string; name: string; price: number }

export interface XpState { level: number; xp: number; totalXp: number; statPoints: number }

export const emptyCounters = (): Counters => ({
  gates: 0, km: 0, hydroDays: 0, journals: 0, cleanFasts: 0, lightsOutNights: 0, nutritionDays: 0,
  dailyQuests: 0, penaltiesSurvived: 0, pushPullEvolutions: 0, strengthEvolutions: 0,
});
