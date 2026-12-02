import Dexie, { type Table } from 'dexie';
import type {
  BodyEntry, CustomReward, DayLog, Fast, GameState, Habit, InventoryItem, JournalEntry, Profile, SessionLog, Settings, SkillProgress,
} from '@/engine/types';

export interface Photo { id?: number; date: string; pose: string; blob: Blob }
export interface KV { key: string; value: unknown }
export interface SyncItem { id?: number; path: string; op: 'set' | 'delete'; data?: unknown; updatedAt: number }

export class HunterDB extends Dexie {
  profile!: Table<Profile, string>;
  settings!: Table<Settings, string>;
  game!: Table<GameState, string>;
  days!: Table<DayLog, string>;
  fasts!: Table<Fast, number>;
  habits!: Table<Habit, string>;
  body!: Table<BodyEntry, number>;
  journal!: Table<JournalEntry, string>;
  sessions!: Table<SessionLog, number>;
  skills!: Table<SkillProgress, string>;
  inventory!: Table<InventoryItem, number>;
  rewards!: Table<CustomReward, string>;
  photos!: Table<Photo, number>;
  kv!: Table<KV, string>;
  syncQueue!: Table<SyncItem, number>;

  constructor(name = 'hunter-protocol') {
    super(name);
    this.version(1).stores({
      profile: 'id', settings: 'id', game: 'id',
      days: 'date', fasts: '++id, startedAt', habits: 'id',
      body: '++id, date', journal: 'date', sessions: '++id, date, gateId',
      skills: 'treeId', inventory: '++id, itemId', rewards: 'id',
      photos: '++id, date, pose',
    });
    this.version(2).stores({ kv: 'key', syncQueue: '++id, path' });
  }
}

export let db = new HunterDB();

/** Tests swap in a fresh database. */
export function useDatabase(next: HunterDB) {
  db = next;
}

export const DATA_TABLES = [
  'profile', 'settings', 'game', 'days', 'fasts', 'habits', 'body', 'journal', 'sessions', 'skills', 'inventory', 'rewards', 'kv',
] as const;
export type DataTable = (typeof DATA_TABLES)[number];
