// Builds the nightly report input from store state.
import { scaledMainBosses, mainBossView, currentSideBoss, sideBossDamage, latestWaist } from '@/engine/bosses';
import { fastHours } from '@/engine/fasting';
import { habitName } from '@/engine/shadows';
import { nightlyReport, weeklyReport, type ReportDay } from '@/engine/report';
import { phaseById } from '@/engine/program';
import { diffDays, localHHMM } from '@/engine/time';
import { xpToNext } from '@/engine/xp';
import { claimState, overallPct } from '@/engine/dailyQuest';
import { findGate } from '@/engine/gates';
import type { HunterState } from '@/store/useHunter';
import { avgs, dqItems, guardrails, programInfo, todayCupTarget, rankInputs } from '@/store/selectors';
import type { DayLog } from '@/engine/types';

export function reportDay(s: HunterState, day: DayLog = s.today): ReportDay {
  const snap = { ...s.snapshot(), today: day };
  const items = dqItems(snap);
  const a = avgs(snap);
  const prog = programInfo(snap);
  const waist = latestWaist(s.body);
  const weightToday = [...s.body].reverse().find((b) => b.date === day.date && b.weightKg !== undefined)?.weightKg ?? null;
  const st = claimState(day.dailyQuest, items, day.penalty.active);
  const f = s.fasts.find((x) => x.startedAt <= s.now) ?? null;
  const j = s.journals.find((x) => x.date === day.date);
  const bosses = scaledMainBosses(s.profile.startWeightKg, s.profile.goalWeightKg);
  const bv = mainBossView(bosses, s.game.bossIndex, a.avg7);
  const side = currentSideBoss(s.game.defeatedSideBosses, s.profile.equipment);
  const sideDmg = side ? sideBossDamage(side, { streak: s.game.streak, waist: rankInputs(snap).waist, startWaistCm: s.profile.startWaistCm, prs: s.game.prs, equipment: s.profile.equipment }) : 0;
  const sessions = s.sessions.filter((x) => x.date === day.date && x.rewarded);
  const training = sessions.length
    ? sessions.map((x) => `Session: ${findGate(x.gateId)?.name ?? x.gateId} · ${x.missions.map((m) => `${m.exerciseId} ${m.sets.length}×${m.sets.map((z) => z.reps ?? `${z.seconds}s`).join('/')}`).join(', ')}`).join('\n')
    : `Rest day: walk ${phaseById(prog.phase).restDay?.walkMin ?? 30} min`;
  const focus = Object.entries(s.game.focus).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join(', ') || 'none';
  return {
    date: day.date, dayN: diffDays(day.date, s.profile.createdAt.slice(0, 10)) + 1, week: Math.max(1, prog.week), phase: prog.phase, deload: prog.deload,
    rank: s.game.rank, level: s.game.level, xp: s.game.xp, xpToNext: xpToNext(s.game.level), streak: s.game.streak, best: s.game.bestStreak, shields: s.game.shields,
    weightToday, avg7: a.avg7, deltaWeek: a.avg7 !== null && a.prev !== null ? Math.round((a.avg7 - a.prev) * 10) / 10 : null,
    waist: waist?.cm ?? null, waistDate: waist?.date, goal: s.profile.goalWeightKg,
    dq: {
      pct: overallPct(day.dailyQuest, items), status: st === 'claimed' ? 'CLAIMED' : st === 'excused' ? 'rest pass' : 'not claimed',
      items: items.map((i) => ({ label: i.label, value: day.dailyQuest[i.key], target: i.target, unit: i.unit, substituted: i.substituted })),
    },
    penalty: day.penalty.active ? 'active' : day.penalty.done ? 'survived' : 'none',
    gold: s.game.gold, statPoints: s.game.statPoints, focus,
    cups: day.cups, cupTarget: todayCupTarget(snap), hydrated: day.hydratedBuff,
    fast: f ? { hours: Math.round(fastHours(f, s.now) * 10) / 10, cups: f.cupsDuring, stages: f.stagesAwarded, endedBy: f.endedBy?.replace('_', ' ') } : null,
    habits: Object.entries(day.ticks).filter(([, v]) => v).map(([k]) => habitName(k)),
    shadows: s.habits.filter((h) => h.risen).map((h) => habitName(h.id)),
    mealTags: day.mealTags, training,
    journal: j ? { energy: j.energy, mood: j.mood, knee: j.kneePain, tingling: j.thighTingling, lightsOut: j.lightsOut, win: j.win, tomorrow: j.tomorrow } : null,
    mainBoss: bv ? `${bv.boss.name} ${bv.hpLeft}/${bv.boss.hp} HP` : 'all defeated',
    sideBoss: side ? `${side.name} ${Math.max(0, Math.round((side.hp - sideDmg) * 10) / 10)}/${side.hp}` : 'all defeated',
    guardrails: guardrails(snap).map((g) => `${g.id} (${g.level}): ${g.message}`),
  };
}

export const todayReport = (s: HunterState) => nightlyReport(reportDay(s));

export function last7Report(s: HunterState): string {
  const days = [...s.recentDays].sort((a, b) => a.date.localeCompare(b.date)).slice(-7);
  const reps = days.map((d) => reportDay(s, d));
  const claimed = days.filter((d) => d.dailyQuest.claimed || d.dailyQuest.excused).length;
  return weeklyReport(reps, {
    avgWeight: avgs(s.snapshot()).avg7, adherencePct: days.length ? (claimed / days.length) * 100 : 0,
    sessions: s.sessions.filter((x) => x.rewarded && days.some((d) => d.date === x.date)).length,
    waterAvg: days.length ? days.reduce((a, d) => a + d.cups, 0) / days.length : 0,
  });
}

export const nowHHMM = (t: number) => localHHMM(t);
