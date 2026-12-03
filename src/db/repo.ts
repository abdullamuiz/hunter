// Thin repositories over Dexie. Every write is immediate (offline-first).
import { db } from './schema';
import type {
  BodyEntry, CustomReward, DayLog, Fast, GameState, Habit, InventoryItem, JournalEntry, Profile, SessionLog, Settings, SkillProgress,
} from '@/engine/types';
import { enqueueSync } from './syncQueue';

/** The uploaded profile photo never leaves the device (friends and the cloud see the hunter portrait). */
export function profileForCloud(p: Profile): Profile {
  const out = { ...p };
  delete out.avatarPhoto;
  return out;
}

export const repo = {
  getProfile: () => db.profile.get('me'),
  putProfile: async (p: Profile) => { await db.profile.put(p); await enqueueSync('profile', profileForCloud(p)); },
  getSettings: () => db.settings.get('settings'),
  putSettings: async (s: Settings) => { await db.settings.put(s); await enqueueSync('settings', s); },
  getGame: () => db.game.get('game'),
  putGame: async (g: GameState) => { await db.game.put(g); await enqueueSync('game', g); },

  getDay: (date: string) => db.days.get(date),
  getDays: (dates: string[]) => db.days.bulkGet(dates),
  daysBetween: (from: string, to: string) => db.days.where('date').between(from, to, true, true).toArray(),
  putDay: async (d: DayLog) => { await db.days.put(d); await enqueueSync(`private/days/${d.date}`, d); },

  activeFast: async (): Promise<Fast | undefined> => (await db.fasts.orderBy('startedAt').reverse().first()),
  recentFasts: (n = 14) => db.fasts.orderBy('startedAt').reverse().limit(n).toArray(),
  putFast: async (f: Fast) => { const id = await db.fasts.put(f); const saved = { ...f, id }; await enqueueSync(`private/fasts/${id}`, saved); return id; },

  getHabits: () => db.habits.toArray(),
  putHabits: async (h: Habit[]) => { await db.habits.bulkPut(h); },

  getBody: () => db.body.orderBy('date').toArray(),
  addBody: async (e: BodyEntry) => { const id = await db.body.add(e); await enqueueSync(`private/body/${id}`, { ...e, id }); return id; },

  getJournal: (date: string) => db.journal.get(date),
  recentJournal: (n = 14) => db.journal.orderBy('date').reverse().limit(n).toArray(),
  putJournal: async (j: JournalEntry) => { await db.journal.put(j); await enqueueSync(`private/journal/${j.date}`, j); },

  recentSessions: (n = 30) => db.sessions.orderBy('date').reverse().limit(n).toArray(),
  putSession: async (s: SessionLog) => { const id = await db.sessions.put(s); await enqueueSync(`private/sessions/${id}`, { ...s, id }); return id; },

  getSkills: () => db.skills.toArray(),
  putSkills: async (s: SkillProgress[]) => { await db.skills.bulkPut(s); },

  getInventory: () => db.inventory.toArray(),
  putInventoryItem: (i: InventoryItem) => db.inventory.put(i),
  getRewards: () => db.rewards.toArray(),
  putReward: (r: CustomReward) => db.rewards.put(r),
  deleteReward: (id: string) => db.rewards.delete(id),

  getKV: async <T>(key: string, fallback: T): Promise<T> => ((await db.kv.get(key))?.value as T) ?? fallback,
  putKV: (key: string, value: unknown) => db.kv.put({ key, value }),
};
