// The 12-weekly Rank Check: take the 20-minute circuit again (home or gym), or keep training.
import { scoreBaseline, type Baseline } from '@/engine/baseline';
import { nextCheckFrom, rankCheckDue, type RankCheckState } from '@/engine/rankCheck';
import { findStep } from '@/data';
import { begin } from '../work';
import { raiseSkills, stepsFromBaseline } from './placement';
import type { GetFn, SetFn } from '../useHunter';

export interface RankCheckActions {
  /** Record the circuit: raises strength steps (never lowers), then rank follows real results as always. */
  takeRankCheck: (b: Baseline) => Promise<void>;
  /** Keep training: the next offer comes in 12 weeks. */
  continueTraining: () => Promise<void>;
}

export function rankCheckActions(get: GetFn, set: SetFn): RankCheckActions {
  const state = (): RankCheckState | undefined => get().game.rankCheck;
  const due = () => { const s = get(); return rankCheckDue(s.game.rankCheck, s.game.programStartDate, s.today.date); };
  return {
    takeRankCheck: async (b) => {
      if (!due() || b.rounds <= 0) return;
      const s0 = get();
      const kg = s0.body.filter((r) => r.weightKg).at(-1)?.weightKg ?? s0.profile.startWeightKg;
      const sc = scoreBaseline(b, kg, s0.profile.sex);
      const prev = state()?.history.at(-1) ?? (s0.kv.baseline ? { points: scoreBaseline(s0.kv.baseline, s0.profile.startWeightKg, s0.profile.sex).points } : undefined);
      // Twelve weeks of logged training is the observation: a C-tier circuit may reach rank-gated steps.
      const moved = await raiseSkills(get, set, stepsFromBaseline(b, s0.profile.equipment, sc.tier === 'C'));
      const s = get();
      const w = begin(s);
      const day = s.today.date;
      const entry = { date: day, mode: b.mode, points: sc.points, rounds: b.rounds, tier: sc.tier };
      w.game = { ...w.game, rankCheck: { nextDay: nextCheckFrom(day), history: [...(state()?.history ?? []), entry], last: { ...b, date: day } } };
      const stepNames = moved.map((t) => findStep(s.skills.find((k) => k.treeId === t)!.currentStepId)?.name).filter(Boolean);
      const diff = prev ? sc.points - prev.points : 0;
      w.overlays.push({
        kind: 'message', title: 'RANK CHECK',
        body: [
          `${b.rounds} rounds · ${sc.points} points${prev ? ` (${diff >= 0 ? '+' : ''}${diff} since last time)` : ''}. Strength tier ${sc.tier}.`,
          stepNames.length ? `Steps raised: ${stepNames.join(', ')}.` : 'Your steps already match this result.',
          'Rank still comes from real results: body, streak and strength steps together. No XP or gold is given for the check. Next Rank Check in 12 weeks.',
        ].join(' '),
      });
      await s.commit(w);
    },

    continueTraining: async () => {
      if (!due()) return;
      const s = get();
      const w = begin(s);
      w.game = { ...w.game, rankCheck: { history: [], ...state(), nextDay: nextCheckFrom(s.today.date) } };
      w.toasts.push({ text: 'Training continues. The next Rank Check comes in 12 weeks.', tone: 'teal' });
      await s.commit(w);
    },
  };
}
