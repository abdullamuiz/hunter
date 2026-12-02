// Guild play (MULTIPLAYER.md §4): raids, leaderboards, duels, invites, nudges. Never body metrics.
import { addDays, diffDays, hhmmToMin } from './time';
import type { DayLog, Fast } from './types';
import type { Rng } from './loot';
import { gameDayKey } from './time';

export const MAX_MEMBERS = 12;
export const MAX_GUILDS_PER_USER = 2;
export const DAMAGE = { dailyQuest: 10, gate: 15, cleanFast: 5, hydration: 5, penalty: 5 } as const;
export const RAID_HP_PER_MEMBER = 300;
export const RAID_REWARD = { gold: 300, minDamage: 30 };
export const DUNGEON_BREAK_HEAL = 15;
export const DUEL = { days: 7, winnerGold: 500, finishXp: 100 };

export const RAID_BOSSES = [
  { id: 'rannamaari', name: 'Rannamaari · Sea Demon', lore: 'The Malé legend rises from the reef.' },
  { id: 'monsoon_djinn', name: 'Monsoon Djinn', lore: 'Hulhangu winds that test every hunter.' },
  { id: 'coral_colossus', name: 'Coral Colossus', lore: 'A reef that learned to walk.' },
  { id: 'kandu_leviathan', name: 'Kandu Leviathan', lore: 'It waits in the channel currents.' },
  { id: 'abyss_warden', name: 'Abyss Warden', lore: 'Guardian of the deep atoll edge.' },
];

/** Weekly raid boss rotates with the week (weeks since a fixed Saturday). */
export function raidBossFor(weekKey: string) {
  const n = Math.floor(diffDays(weekKey, '2026-01-03') / 7);
  return RAID_BOSSES[((n % RAID_BOSSES.length) + RAID_BOSSES.length) % RAID_BOSSES.length];
}

export const raidHp = (members: number) => RAID_HP_PER_MEMBER * Math.max(1, members);

/** A member's raid damage for one week, from their own logs (counted once per event). */
export function weeklyDamage(days: DayLog[], fasts: Fast[], weekKey: string): number {
  const end = addDays(weekKey, 6);
  const inWeek = (d: string) => d >= weekKey && d <= end;
  let dmg = 0;
  for (const d of days.filter((x) => inWeek(x.date))) {
    if (d.dailyQuest.claimed) dmg += DAMAGE.dailyQuest;
    dmg += d.gatesRewarded.length * DAMAGE.gate;
    if (d.xpAwarded['hydro:day'] !== undefined) dmg += DAMAGE.hydration;
    if (d.penalty.done) dmg += DAMAGE.penalty;
  }
  for (const f of fasts) if (f.clean && f.endedAt && inWeek(gameDayKey(f.endedAt))) dmg += DAMAGE.cleanFast;
  return dmg;
}

export interface RaidView { hp: number; hpLeft: number; defeated: boolean; top3: [string, number][]; eligible: string[]; total: number }

export function raidState(members: number, damage: Record<string, number>, healed = 0): RaidView {
  const hp = raidHp(members);
  const total = Object.values(damage).reduce((a, b) => a + b, 0);
  const hpLeft = Math.max(0, Math.min(hp, hp - total + healed));
  const sorted = Object.entries(damage).sort((a, b) => b[1] - a[1]);
  return {
    hp, hpLeft, defeated: hpLeft === 0, total, top3: sorted.slice(0, 3),
    eligible: hpLeft === 0 ? sorted.filter(([, d]) => d >= RAID_REWARD.minDamage).map(([k]) => k) : [],
  };
}

/** Raids are keyed by week: a new week starts a fresh raid at full HP. */
export const raidKey = (weekKey: string) => weekKey;
export function isNewWeek(raidWeek: string | undefined, currentWeek: string) {
  return raidWeek !== currentWeek;
}

export type BoardMetric = 'xp' | 'streak' | 'gates' | 'quests';
export interface BoardRow { uid: string; name: string; rank: string; level: number; xp: number; streak: number; gates: number; quests: number; claimedToday: boolean; me?: boolean; demo?: boolean }

/** Weekly leaderboard; ties broken by level, then name. No weight boards — ever. */
export function leaderboard(rows: BoardRow[], metric: BoardMetric): BoardRow[] {
  return [...rows].sort((a, b) => b[metric] - a[metric] || b.level - a.level || a.name.localeCompare(b.name));
}

export type DuelMetric = 'quests' | 'gates' | 'hydration';
export interface DuelResult { winners: string[]; tie: boolean; goldTo: string[]; xpTo: string[] }

/** Winner +500 gold; both +100 XP on completion; ties = both win. */
export function duelResult(a: string, b: string, scores: Record<string, number>): DuelResult {
  const sa = scores[a] ?? 0, sb = scores[b] ?? 0;
  const tie = sa === sb;
  const winners = tie ? [a, b] : sa > sb ? [a] : [b];
  return { winners, tie, goldTo: winners, xpTo: [a, b] };
}

export const duelDay = (startDay: string, today: string) => Math.min(DUEL.days, Math.max(1, diffDays(today, startDay) + 1));
export const duelFinished = (startDay: string, today: string) => diffDays(today, startDay) >= DUEL.days;

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L

export function inviteCode(rng: Rng): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
  return s;
}

export const validCode = (c: string) => /^[A-Z0-9]{6}$/.test(c);

/** One "the gate is closing" nudge per member per day, only after 20:00 and only if they haven't claimed. */
export function canNudge(nowLocalMin: number, targetClaimed: boolean, alreadyNudgedToday: boolean): boolean {
  return nowLocalMin >= hhmmToMin('20:00') && !targetClaimed && !alreadyNudgedToday;
}

export const canJoin = (memberCount: number, myGuildCount: number) => memberCount < MAX_MEMBERS && myGuildCount < MAX_GUILDS_PER_USER;

export const REACTIONS = ['⚔️', '🔥', '💪'] as const;

/** One reaction per user per post: tapping the same one removes it, another one replaces it. */
export function react(reactions: Record<string, string>, uid: string, emoji: string): Record<string, string> {
  const next = { ...reactions };
  if (next[uid] === emoji) delete next[uid];
  else next[uid] = emoji;
  return next;
}
