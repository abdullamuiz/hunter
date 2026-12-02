import { weeklyDamage, type BoardRow } from '@/engine/guild';
import type { HunterState } from '@/store/useHunter';
import { weekKeyNow } from '@/store/selectors';

export function myRow(s: HunterState, uid = 'me'): BoardRow {
  return {
    uid, name: s.profile.hunterName, rank: s.game.rank, level: s.game.level, xp: s.game.weeklyXp.xp, streak: s.game.streak,
    gates: s.game.weeklyXp.gates, quests: Math.min(7, s.game.weeklyXp.quests), claimedToday: s.today.dailyQuest.claimed, me: true,
  };
}

export const myDamage = (s: HunterState) => weeklyDamage(s.recentDays, s.fasts, weekKeyNow(s.snapshot()));
