// Placement Trial actions: retest inside the app, then assign D or C from observed data (never XP or gold).
import { bestBodyFat, navyBodyFat, placeHunter, trialView, type BodyIn, type PlacementState, type TrialEvidence } from '@/engine/placement';
import { bmi, estBodyFat } from '@/engine/physique';
import { baselineSteps, type Baseline } from '@/engine/baseline';
import { treeSteps } from '@/engine/program';
import { EXERCISES, SYSTEM } from '@/data';
import type { Equipment } from '@/engine/types';
import type { BodyEntry, Profile } from '@/engine/types';
import { avgs, type Snapshot } from '../selectors';
import { begin, type Work } from '../work';
import { repo } from '@/db/repo';
import type { GetFn, SetFn } from '../useHunter';

export interface PlacementActions {
  retestPlacement: (b: Baseline) => Promise<void>;
  finishPlacement: () => Promise<void>;
  skipPlacement: () => Promise<void>;
  /** Called on rollover: ends a trial that ran past 14 days at Rank E. */
  checkPlacement: () => Promise<void>;
}

const latest = <K extends keyof BodyEntry>(rows: BodyEntry[], k: K) => [...rows].reverse().find((r) => r[k] !== undefined)?.[k];

/** Body numbers for placement: logged values from the trial window win, onboarding numbers fill the gaps. */
export function bodyInput(p: Profile, rows: BodyEntry[], avgKg: number | null): BodyIn {
  const kg = avgKg ?? latest(rows, 'weightKg') ?? p.startWeightKg;
  const waistCm = latest(rows, 'waistCm') ?? p.startWaistCm;
  const neck = latest(rows, 'neckCm') ?? p.startNeckCm;
  const hipCm = latest(rows, 'hipCm') ?? p.startHipCm;
  const scan = [...rows].reverse().find((r) => r.scan?.bodyFatPct)?.scan?.bodyFatPct;
  const est = estBodyFat(bmi(kg, p.heightCm), p.age, p.sex);
  return { sex: p.sex, heightCm: p.heightCm, kg, waistCm, hipCm, fat: bestBodyFat(est, navyBodyFat(p.sex, p.heightCm, waistCm, neck, hipCm), scan) };
}

/** Steps a rank requirement checks (the lowest per tree): unobserved claims stay below them. */
const RANK_GATED: Record<string, string> = (() => {
  const push = SYSTEM.ranks.map((r) => r.req.pushStepAtLeast).filter((x): x is string => !!x);
  const ids = treeSteps('push', []).map((st) => st.id);
  push.sort((a, b) => ids.indexOf(a) - ids.indexOf(b));
  const out: Record<string, string> = {};
  if (push.length) out.push = push[0];
  return out;
})();

/** Starting steps from a baseline. `observed` (the in-app retest that placed the hunter at C) lifts the rank-gate cap. */
export function stepsFromBaseline(b: Baseline, eq: Equipment[], observed = false): Record<string, string> {
  return baselineSteps(b, (stepId) => {
    const t = EXERCISES.trees.find((x) => treeSteps(x.id, eq).some((st) => st.id === stepId));
    return t ? { tree: t.id, ids: treeSteps(t.id, eq).map((st) => st.id) } : null;
  }, observed ? {} : RANK_GATED);
}

export function trialEvidence(s: Snapshot & { body: BodyEntry[] }, start: string): TrialEvidence {
  const rows = s.body.filter((b) => b.date >= start);
  const days = [...s.recentDays.filter((d) => d.date !== s.today.date), s.today].filter((d) => d.date >= start);
  return {
    weighIns: new Set(rows.filter((r) => r.weightKg !== undefined).map((r) => r.date)).size,
    waistLogged: rows.some((r) => r.waistCm !== undefined),
    claims: days.filter((d) => d.dailyQuest.claimed).length,
  };
}

/** Move skill trees up to the given steps (never down). Returns the trees that moved. */
export async function raiseSkills(get: GetFn, set: SetFn, steps: Record<string, string>): Promise<string[]> {
  const s = get();
  const moved: string[] = [];
  const skills = s.skills.map((k) => {
    const to = steps[k.treeId];
    if (!to) return k;
    const ids = treeSteps(k.treeId, s.profile.equipment).map((st) => st.id);
    if (ids.indexOf(to) <= ids.indexOf(k.currentStepId)) return k;
    moved.push(k.treeId);
    return { ...k, currentStepId: to, unlockHits: 0 };
  });
  if (moved.length) { await repo.putSkills(skills); set({ skills }); }
  return moved;
}

function close(w: Work, p: PlacementState, result: PlacementState['result'], day: string) {
  w.game = { ...w.game, placement: { ...p, status: 'done', result, endDay: day } };
}

export function placementActions(get: GetFn, set: SetFn): PlacementActions {
  const snap = () => { const s = get(); return { ...s.snapshot(), body: s.body }; };
  return {
    retestPlacement: async (values) => {
      const s = get();
      const p = s.game.placement;
      if (!p || p.status !== 'trial' || !trialView(p, s.today.date, trialEvidence(snap(), p.startDay)).canRetest) return;
      const w = begin(s);
      w.game = { ...w.game, placement: { ...p, retest: { ...values, date: s.today.date }, retestDay: s.today.date } };
      w.toasts.push({ text: 'Placement test recorded. The System is watching.', tone: 'teal' });
      await s.commit(w);
    },

    finishPlacement: async () => {
      const s = get();
      const p = s.game.placement;
      if (!p || p.status !== 'trial' || !p.retest) return;
      const v = trialView(p, s.today.date, trialEvidence(snap(), p.startDay));
      if (!v.ready) return;
      const rows = s.body.filter((b) => b.date >= p.startDay);
      const r = placeHunter(bodyInput(s.profile, rows, avgs(s.snapshot()).avg7), p.retest);
      const w = begin(s);
      close(w, p, r.rank, s.today.date);
      // The observed retest also sets starting steps (only ever raising them). Only a C placement may reach rank-gated steps.
      await raiseSkills(get, set, stepsFromBaseline(p.retest, s.profile.equipment, r.rank === 'C'));
      const order = ['E', 'D', 'C'];
      if (order.indexOf(r.rank) > order.indexOf(w.game.rank)) {
        w.game.rank = r.rank;
        w.game.rankHistory = [...w.game.rankHistory, { rank: r.rank, date: s.today.date }];
      }
      const why = `Body: Rank ${r.body}. Strength: Rank ${r.strength}. You are placed at the lower of the two.`;
      w.overlays.push({ kind: 'message', title: 'PLACEMENT COMPLETE', body: r.rank === 'E'
        ? `Rank E. ${why} Every rank above is earned the same way: real results. No XP or gold is given for placement.`
        : `Rank ${r.rank}. ${why} Your Daily Quest now matches this rank. No XP or gold is given for placement.` });
      await s.commit(w);
    },

    skipPlacement: async () => {
      const s = get();
      const p = s.game.placement;
      if (!p || p.status !== 'trial') return;
      const w = begin(s);
      w.game = { ...w.game, placement: { ...p, status: 'skipped', endDay: s.today.date } };
      w.toasts.push({ text: 'Placement skipped. You rise from Rank E.', tone: 'violet' });
      await s.commit(w);
    },

    checkPlacement: async () => {
      const s = get();
      const p = s.game.placement;
      if (!p || p.status !== 'trial' || !trialView(p, s.today.date, trialEvidence(snap(), p.startDay)).expired) return;
      const w = begin(s);
      close(w, p, 'E', s.today.date);
      w.toasts.push({ text: 'Placement window closed. You stay at your current rank and rise with real results.', tone: 'violet' });
      await s.commit(w);
    },
  };
}
