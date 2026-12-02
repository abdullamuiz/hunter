import { useHunter } from '@/store/useHunter';
import { skillWebNodes } from '@/engine/skillWeb';
import { risenCount } from '@/engine/shadows';
import { avgs, journey, isRunningUnlocked } from '@/store/selectors';
import { toPublicCard, type PublicCard } from './publicCard';

export function buildCard(guildIds: string[], now = Date.now()): PublicCard {
  const s = useHunter.getState();
  const snap = s.snapshot();
  const web = Object.fromEntries(skillWebNodes({
    risen: risenCount(s.habits), streak: s.game.streak, km: s.game.counters.km, cardioStepIndex: 0, rank: s.game.rank,
    runningUnlocked: isRunningUnlocked(snap), runUnlocks: 0, counters: s.game.counters, displaySkills: s.game.skillsAchieved.length,
  }).map((n) => [n.id, n.level]));
  return toPublicCard({
    profile: s.profile, game: s.game, habits: s.habits, claimedToday: s.today.dailyQuest.claimed, skillWeb: web, avg7: avgs(snap).avg7,
    journey: journey(s.profile), ownedItems: s.inventory.map((i) => i.itemId), guildIds, now,
  });
}

