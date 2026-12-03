import type { QuestSessionLog } from '@/engine/questSession';
import type { Rank } from '@/data';
import type { RunState } from '@/lib/gateRun';
import type {
  BodyEntry, CustomReward, DayLog, Dish, Fast, GameState, Habit, InventoryItem, JournalEntry, Profile, SessionLog, Settings, SkillProgress,
} from '@/engine/types';

export type Overlay =
  | { kind: 'levelUp'; level: number }
  | { kind: 'questComplete'; lines: string[]; loot: string[]; hidden?: boolean }
  | { kind: 'bossDefeated'; name: string; xp: number; gold: number }
  | { kind: 'reassessment'; rank: Rank }
  | { kind: 'arise'; habit: string }
  | { kind: 'penaltyCleared'; loot: string[] }
  | { kind: 'gateCleared'; name: string; xp: number; gold: number; red?: boolean }
  | { kind: 'evolve'; treeId: string; from: string; to: string }
  | { kind: 'message'; title: string; body: string };

export interface Toast { id: number; text: string; tone?: 'gold' | 'teal' | 'red' | 'cyan' | 'violet' }

import type { Baseline } from '@/engine/baseline';

export interface KvState {
  jointFlagDays: string[];
  supplements: string[];
  lastFoodAt?: number;
  baseTests: Record<string, number>;
  dungeonBreaks: number;
  raidHealed: number;
  feed: { id: string; text: string; at: number }[];
  blood?: Record<string, string>;
  dishes?: Dish[];
  /** Reward Meal tokens (banked) and the last week checked for them. */
  rewardMeals?: { tokens: number; checkedWeek?: string };
  /** The 20-minute Baseline from onboarding (moves, rounds). */
  baseline?: Baseline;
  /** Rated Daily Quest sessions, newest last (max 14). */
  questSessions?: QuestSessionLog[];
}

export const emptyKv = (): KvState => ({ jointFlagDays: [], supplements: [], baseTests: {}, dungeonBreaks: 0, raidHealed: 0, feed: [] });

export interface DataState {
  ready: boolean;
  now: number;
  profile: Profile;
  settings: Settings;
  game: GameState;
  today: DayLog;
  recentDays: DayLog[];
  habits: Habit[];
  skills: SkillProgress[];
  fasts: Fast[]; // newest first
  activeFast?: Fast;
  body: BodyEntry[];
  journals: JournalEntry[];
  sessions: SessionLog[];
  inventory: InventoryItem[];
  rewards: CustomReward[];
  kv: KvState;
  activeRun?: RunState;
  runHidden?: boolean;
  pendingDouble?: boolean;
  overlays: Overlay[];
  toasts: Toast[];
}
