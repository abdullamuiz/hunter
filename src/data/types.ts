// Typed views over /data/*.json. Engine code imports from ./index, never the raw JSON.

export type Rank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'N' | 'M';
export const RANKS: Rank[] = ['E', 'D', 'C', 'B', 'A', 'S', 'N', 'M'];
export type AttrId = 'STR' | 'AGI' | 'VIT' | 'INT' | 'SEN';
export type Equipment = 'pullup_bar' | 'park_bar' | 'table' | 'chair' | 'backpack' | 'band';
export type DqKey = 'push' | 'core' | 'legs' | 'walk';
export type DqUnit = 'reps' | 'sec' | 'km' | 'min';

export interface RankReq {
  onboarding?: boolean;
  avgWeightMax?: number;
  streakMin?: number;
  phaseComplete?: number;
  waistMax?: number;
  pushStepAtLeast?: string;
  bestStreakMin?: number;
  squatStepAtLeast?: string;
  waistMaxOrVfl?: [number, number];
  skill?: string;
  skillAny?: string[];
  dailyQuestRankSCompleted?: number;
  holdSMonths?: number;
  secondSkill?: boolean;
  continuousRunKm?: number;
}
export interface RankDef { id: Rank; title: string; req: RankReq; note?: string }

export type LootEntry =
  | { w: number; type: 'gold'; min: number; max: number }
  | { w: number; type: 'item'; id: string }
  | { w: number; type: 'shield'; amount: number };

export interface FastStage { h: number; name: string; xp: number }
export interface AttrDef { id: AttrId; name: string; color: string; base: string; focus: string }
export interface SkillWebNode { id: string; name: string; pos: string; levelFrom: string; max: number; lockedUntil?: string }
export interface HabitDef { id: string; name: string; xp: number }

export interface SystemData {
  identity: { classTitle: string; titleFormat: string; rankDisplay: Record<string, string> };
  level: { xpToNext: string; statPointsPerLevel: number };
  ranks: RankDef[];
  lootTable: LootEntry[];
  buffs: { id: string; name: string; trigger: string; xpMult?: number; goldMult?: number }[];
  buffMultCap: number;
  hydration: {
    cupMl: number; targetTraining: number; targetRest: number; xpPerCup: number; xpTarget: number;
    xpMorning500: number; xpLemon: number;
  };
  fasting: {
    stages: FastStage[]; xpCapHours: number; breakNowHours: number; minCupsDuringFast: number;
    windowBreakBonus: { xp: number; minHours: number; window: [string, string] };
    cleanFast: { minHours: number }; hungerSos: { label: string };
  };
  attributes: AttrDef[];
  skillWeb: SkillWebNode[];
  shadowHabits: { riseAfterDays: number; fadeAfterMissedDays: number; passiveXpShare: number; habits: HabitDef[] };
}

export interface DqItem {
  key: DqKey; label: string; target: number; unit: DqUnit;
  alt?: { label: string; when: string; target?: number; unit?: DqUnit };
}
export interface DailyQuestData {
  title: string; resetHour: number;
  rewards: { xp: number; gold: number; statPoints: number };
  hiddenQuest: { unlockRank: Rank; multiplier: number; maxPerWeek: number; reward: { gold: number } };
  steps: Record<DqUnit, [number, number]>;
  ranks: Record<'E' | 'D' | 'C' | 'B' | 'A' | 'S', DqItem[]>;
  /** Gym set targets (reps) for the hunter's own moves; the walk comes from the home set. */
  gymRanks: Record<'E' | 'D' | 'C' | 'B' | 'A' | 'S', Record<'push' | 'legs' | 'core', number>>;
  penaltyQuest: {
    default: { label: string; minutes: number };
    kneeMode: { label: string; minutes: number };
    rewards: { xp: number; statPoints: number; lootBox: boolean };
  };
}

export type GateType = 'normal' | 'red' | 'instance' | 'double' | 'jobChange' | 'safeZone';
export interface GateDef {
  id: string; rank?: Rank; type: GateType; name: string; place?: string; desc: string; lore?: string;
  template: string | null; xp: number; gold: number;
}
export interface GatesData {
  types: Record<GateType, { label: string; color: string; minRank?: Rank; rules: string }>;
  gates: GateDef[]; special: GateDef[]; instances: GateDef[];
}

export interface Slot {
  tree?: string; step?: string; sets?: number; restSec?: number; minutes?: number; rounds?: number;
  fixed?: string; totalReps?: number; km?: number;
}
export interface DayTemplate { id: string; name: string; slots: Slot[]; finisher?: Slot; note?: string; setsOverride?: number; rir?: number }
export interface Phase {
  id: number; name: string; weeks: [number, number]; goal: string; trainingDaysPerWeek: number; rir: number;
  dayTemplates: DayTemplate[]; restDay?: { walkMin: number; mobility: boolean }; techniques?: string[];
}
export interface ProgramData {
  deloadEvery: number; phases: Phase[]; deloadTemplate: DayTemplate; specialTemplates: DayTemplate[];
  techniques: Record<string, string>;
}

export interface ExerciseStep {
  id: string; name: string; requires: string[]; prescription: string;
  unlock: { sets?: number; reps?: number; seconds?: number; [k: string]: unknown } | null;
  setup: string; cues: string[]; mistakes: string[]; safety: string; meralgiaCaution?: boolean;
}
export interface SkillTree { id: string; name: string; muscles: string[]; steps: ExerciseStep[]; variants?: Record<string, string[]> }
export interface ExercisesData {
  universalCues: string[]; trees: SkillTree[];
  warmup: { name: string; dose: string }[]; cooldown: { name: string; dose: string }[];
  media: { source: string; license: string; pathPattern: string; copyTo: string; map: Record<string, string>; noFrames: string[] };
}

export interface QuestDef { id: string; label: string; detail?: string; xp: number; dayTypes?: string[]; phaseMin?: number; weekday?: number; rule?: string }
export interface QuestsData {
  vitals: QuestDef[]; training: QuestDef[]; recovery: QuestDef[]; weekly: QuestDef[];
  dynamic: Record<string, QuestDef>;
}

export interface MainBoss { id: string; name: string; type: 'weight'; fromKg: number; toKg: number; hp: number; xp: number; lore: string }
export interface SideBoss {
  id: string; name: string; type: 'streak' | 'waist' | 'strength'; hp: number; xp: number;
  fromCm?: number; toCm?: number; exercise?: string; unit?: string; requires?: string[];
}
export interface BossesData { main: MainBoss[]; side: SideBoss[]; lootSeeds: string[] }

export type Rarity = 'c' | 'u' | 'r' | 'l';
export interface ShopItemDef { id: string; name: string; desc?: string; price: number; rarity: Rarity; icon?: string; usable?: boolean; requires?: string }
export interface ShopData {
  items: ShopItemDef[]; realRewardSeeds: ShopItemDef[];
  lootOnly: { id: string; name: string; desc: string; usable: boolean }[];
}

export interface ProfileSeed {
  profile: {
    hunterName: string; age: number; sex: 'male' | 'female'; heightCm: number; startWeightKg: number; goalWeightKg: number;
    startWaistCm: number; activityFactor: number; frame: 'V' | 'H' | 'A'; equipment: Equipment[];
  };
  baselineScan: { date: string; bodyFatPct: number; vfl: number; abdominalCircCm: number };
  settings: {
    trainingDays: number[]; trainingTime: string; eatWindow: { start: string; end: string }; cutoff: string; phoneOff: string;
    hydroTargetTrainingCups: number; hydroTargetRestCups: number; hydroReminderEveryMin: number;
    hydroReminderWindow: { start: string; end: string };
  };
  supplements: { id: string; name: string; dose: string; when: string }[];
}

export type FoodGroup = 'protein' | 'volume' | 'fat' | 'carb' | 'free';
export interface Food { id: string; name: string; group: FoodGroup; purine: 'low' | 'moderate' | 'high'; tag?: string }
export interface FoodsData {
  groups: { id: FoodGroup; name: string; rule: string }[];
  foods: Food[];
  tips: { tag: string; text: string }[];
  /** One-tap starter dishes (CPB + desi plates). */
  starters: { name: string; foods: string[] }[];
}
