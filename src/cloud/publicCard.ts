// The public hunter card: effort only. Never weight, waist, scans, photos, flags, journal, meals or fasting details.
import type { Rank } from '@/data';
import { hunterTitle, journeyPct } from '@/engine/ranks';
import { risenCount } from '@/engine/shadows';
import type { GameState, Habit, Profile } from '@/engine/types';
import type { Journey } from '@/engine/ranks';

export interface PublicCard {
  hunterName: string; emblem: 'default' | 'gold'; frame: 'default' | 'abyssal'; rank: Rank; level: number; title: string;
  streak: number; weekKey: string; weeklyXp: number; weeklyGates: number; weeklyQuests: number; claimedToday: boolean;
  shadowsRisen: number; skillWeb: Record<string, number>; journeyPct?: number; guildIds: string[]; updatedAt: number;
}

export const FORBIDDEN_KEYS = ['weightKg', 'waistCm', 'avg7', 'bodyFatPct', 'vfl', 'healthFlags', 'journal', 'mealTags', 'fast', 'photos', 'why', 'badEnding', 'survey', 'postpartum'];

export interface CardInput {
  profile: Profile; game: GameState; habits: Habit[]; claimedToday: boolean; skillWeb: Record<string, number>;
  avg7: number | null; journey: Journey; ownedItems: string[]; guildIds: string[]; now: number;
}

export function toPublicCard(i: CardInput): PublicCard {
  const card: PublicCard = {
    hunterName: i.profile.hunterName.slice(0, 24), emblem: i.ownedItems.includes('emblem_gold') ? 'gold' : 'default',
    frame: i.ownedItems.includes('frame_abyssal') ? 'abyssal' : 'default', rank: i.game.rank, level: Math.round(i.game.level),
    title: i.game.activeTitle ?? hunterTitle(i.game.rank), streak: i.game.streak, weekKey: i.game.weeklyXp.weekKey,
    weeklyXp: Math.round(i.game.weeklyXp.xp), weeklyGates: i.game.weeklyXp.gates, weeklyQuests: i.game.weeklyXp.quests,
    claimedToday: i.claimedToday, shadowsRisen: risenCount(i.habits), skillWeb: i.skillWeb, guildIds: i.guildIds, updatedAt: i.now,
  };
  // Opt-in only, and only a percentage — never kilograms.
  if (i.profile.shareJourney) card.journeyPct = Math.round(journeyPct(i.avg7, i.journey) * 100);
  return card;
}

/** Throttle: at most one write per `ms`; the latest value wins and is flushed when the window opens. */
export function createThrottledWriter<T>(write: (v: T) => Promise<void>, ms: number, clock: () => number, schedule = (fn: () => void, d: number) => setTimeout(fn, d)) {
  let last = -Infinity;
  let pending: T | null = null;
  let timer = false;
  const flush = async () => {
    timer = false;
    if (pending === null) return;
    const v = pending;
    pending = null;
    last = clock();
    await write(v);
  };
  return {
    push(v: T) {
      pending = v;
      const wait = last + ms - clock();
      if (wait <= 0) return flush();
      if (!timer) {
        timer = true;
        schedule(() => void flush(), wait);
      }
      return Promise.resolve();
    },
  };
}
