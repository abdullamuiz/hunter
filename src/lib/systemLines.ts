import type { SysLine } from '@/components/SystemWindow';
import { addDays } from '@/engine/time';
import { nextRank, rankDef, requirementStatus } from '@/engine/ranks';
import type { HunterState } from '@/store/useHunter';
import { guardrails, inRecovery, journey, rankInputs } from '@/store/selectors';

/** 1–4 dynamic System lines for the Quest tab (guardrails first; never shaming). */
export function systemLines(s: HunterState): SysLine[] {
  const snap = s.snapshot();
  const out: SysLine[] = [];
  const g = guardrails(snap);
  for (const x of g.filter((y) => y.level === 'stop')) out.push({ tag: 'GUARD', text: x.message, level: 'stop' });
  if (s.today.penalty.active) out.push({ tag: 'ALERT', text: 'Penalty Zone active. Survive it to unlock today’s claim.', level: 'warn' });
  const missedYesterday = s.game.lastMissDay === addDays(s.today.date, -1);
  if (missedYesterday && s.game.streak === 0 && s.profile.badEnding) out.push({ tag: 'BAD END', text: s.profile.badEnding });
  else if (missedYesterday && s.profile.why) out.push({ tag: 'WHY', text: s.profile.why });
  for (const x of g.filter((y) => y.level !== 'stop')) out.push({ tag: x.id === 'G2' ? 'WATER' : 'GUARD', text: x.message, level: x.level });
  if (s.today.hydratedBuff) out.push({ tag: 'BUFF', text: 'HYDRATED — +10% XP for the rest of the day.' });
  const dq = s.today.dailyQuest;
  out.push({ tag: 'SYSTEM', text: dq.claimed ? 'Daily Quest cleared. The System is satisfied.' : dq.excused ? 'Rest Day Pass active. Recover well.' : 'Daily quests generated.' });
  const nr = nextRank(s.game.rank);
  if (nr) {
    // Pregnancy and postpartum recovery: no weight targets on screen; effort goals only.
    const recovery = inRecovery(s.profile, s.today.date);
    const pending = requirementStatus(rankDef(nr), rankInputs(snap), journey(s.profile)).filter((r) => !r.met && !(recovery && r.body));
    if (pending[0]) out.push({ tag: 'RANK', text: `Next: ${rankDef(nr).title} — ${pending[0].label}${pending[0].progress ? ` (now ${pending[0].progress})` : ''}` });
  }
  return out.slice(0, 5);
}
