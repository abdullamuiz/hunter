import { repo } from '@/db/repo';
import { addToCounter } from '@/engine/dailyQuest';
import { doubleDungeonGate, findGate, gateRewards, rollDoubleDungeon } from '@/engine/gates';
import { rollLoot } from '@/engine/loot';
import { BASE_TESTS, evolve, registerSession } from '@/engine/program';
import type { SessionLog } from '@/engine/types';
import type { RunState } from '@/lib/gateRun';
import { now, rng } from '@/lib/clock';
import { jointActive, kneePainNow, mults, weekKeyNow } from '../selectors';
import { addGold, applyLoot, award, begin } from '../work';
import type { GetFn, SetFn } from '../useHunter';

export interface MissionResult { exerciseId: string; treeId: string; sets: { reps?: number; seconds?: number }[] }
export interface GateRun { gateId: string; startedAt: number; missions: MissionResult[]; finisherKm?: number }

export interface GateActions {
  completeGate: (run: GateRun) => Promise<{ rewarded: boolean; double: boolean }>;
  emergencyExit: (run: GateRun) => Promise<void>;
  clearDoubleDungeon: () => Promise<void>;
  evolveTree: (treeId: string) => Promise<void>;
  submitJobChange: (results: Record<string, number>) => Promise<boolean>;
  saveRun: (run: RunState | null) => Promise<void>;
  dismissDouble: () => void;
}

const DISPLAY_SKILLS: Record<string, { key: string; seconds: number }> = {
  hollow_hold: { key: 'hollow_hold_30s', seconds: 30 },
  frog_stand: { key: 'frog_stand_15s', seconds: 15 },
  chair_lsit: { key: 'chair_lsit_10s', seconds: 10 },
};

export function gateActions(get: GetFn, set: SetFn): GateActions {
  async function saveSession(log: SessionLog) {
    const id = await repo.putSession(log);
    set({ sessions: [{ ...log, id }, ...get().sessions] });
  }
  const iso = () => new Date(now()).toISOString();

  return {
    completeGate: async (run) => {
      const s = get();
      const gate = findGate(run.gateId);
      if (!gate) return { rewarded: false, double: false };
      const snap = s.snapshot();
      const m = mults(snap);
      const w = begin(s);
      w.kv = { ...s.kv };
      const already = s.today.gatesRewarded.includes(gate.id);
      let xp = 0, gold = 0;
      if (!already) {
        const r = gateRewards(gate, m.gateXp, m.gold);
        xp = award(w, r.xp, gate.name, `gate:${gate.id}`, 1);
        gold = addGold(w, r.gold);
        w.today.gatesRewarded = [...w.today.gatesRewarded, gate.id];
        w.game.counters.gates += 1;
        w.game.weeklyXp.gates += 1;
        if (gate.type === 'red') w.game.redGateWeek = weekKeyNow(snap);
        if (gate.type === 'instance') {
          const key = s.inventory.find((i) => i.itemId === 'instant_key' && !i.usedAt);
          if (key) {
            const used = { ...key, usedAt: iso() };
            await repo.putInventoryItem(used);
            set({ inventory: get().inventory.map((i) => (i.id === key.id ? used : i)) });
          }
        }
        w.kv.feed = [{ id: `g${now()}`, text: `${s.profile.hunterName} cleared ${gate.name}`, at: now() }, ...w.kv.feed].slice(0, 30);
        w.overlays.push({ kind: 'gateCleared', name: gate.name, xp, gold, red: gate.type === 'red' });
      }
      if (run.finisherKm) {
        w.today.dailyQuest = addToCounter(w.today.dailyQuest, 'walk', run.finisherKm);
        w.game.counters.km = Math.round((w.game.counters.km + run.finisherKm) * 10) / 10;
      }
      // PRs, display skills and skill-tree progress.
      const skills = [...s.skills];
      for (const mr of run.missions) {
        const bestReps = Math.max(0, ...mr.sets.map((x) => x.reps ?? 0));
        const bestSec = Math.max(0, ...mr.sets.map((x) => x.seconds ?? 0));
        const pr = w.game.prs[mr.exerciseId];
        if ((bestReps && bestReps > (pr?.reps ?? 0)) || (bestSec && bestSec > (pr?.seconds ?? 0)))
          w.game.prs = { ...w.game.prs, [mr.exerciseId]: { reps: Math.max(bestReps, pr?.reps ?? 0) || undefined, seconds: Math.max(bestSec, pr?.seconds ?? 0) || undefined, date: s.today.date } };
        const ds = DISPLAY_SKILLS[mr.exerciseId];
        if (ds && bestSec >= ds.seconds && !w.game.skillsAchieved.includes(ds.key)) w.game.skillsAchieved = [...w.game.skillsAchieved, ds.key];
        const i = skills.findIndex((k) => k.treeId === mr.treeId && k.currentStepId === mr.exerciseId);
        if (i >= 0) {
          const counted = mr.sets.filter((x) => (x.reps ?? 0) > 0 || (x.seconds ?? 0) > 0);
          const minReps = counted.length ? Math.min(...counted.map((x) => x.reps ?? 0)) : 0;
          const minSec = counted.length ? Math.min(...counted.map((x) => x.seconds ?? 0)) : 0;
          const r = registerSession(skills[i], { sets: counted.length, reps: minReps, seconds: minSec }, s.profile.equipment);
          skills[i] = r.progress;
          if (r.evolveReady) w.overlays.push({ kind: 'evolve', treeId: mr.treeId, from: mr.exerciseId, to: '' });
        }
      }
      w.skills = skills;
      await saveSession({ date: s.today.date, gateId: gate.id, startedAt: run.startedAt, finishedAt: now(), missions: run.missions.map(({ exerciseId, sets }) => ({ exerciseId, sets })), rewarded: !already });
      const double = !already && rollDoubleDungeon(rng, gate, s.game.rank, kneePainNow(snap), jointActive(snap));
      set({ activeRun: undefined, pendingDouble: double });
      await get().commit(w);
      await repo.putKV('activeRun', null);
      return { rewarded: !already, double };
    },

    emergencyExit: async (run) => {
      const s = get();
      set({ activeRun: undefined });
      await repo.putKV('activeRun', null);
      await saveSession({ date: s.today.date, gateId: run.gateId, startedAt: run.startedAt, finishedAt: now(), missions: run.missions.map(({ exerciseId, sets }) => ({ exerciseId, sets })), rewarded: false, emergencyExit: true });
      s.toast('Emergency exit. No reward, no penalty — look after yourself.', 'red');
    },

    clearDoubleDungeon: async () => {
      const s = get();
      const g = doubleDungeonGate();
      const w = begin(s);
      const xp = award(w, g.xp, g.name, `gate:${g.id}`, mults(s.snapshot()).xp);
      const gold = addGold(w, g.gold);
      const loot = applyLoot(w, rollLoot(rng), iso());
      w.overlays.push({ kind: 'questComplete', lines: ['DOUBLE DUNGEON CLEARED', `+${xp} XP · +${gold} gold`], loot });
      await s.commit(w);
      set({ pendingDouble: false });
    },

    evolveTree: async (treeId) => {
      const s = get();
      const sp = s.skills.find((k) => k.treeId === treeId);
      if (!sp) return;
      const next = evolve(sp, s.profile.equipment);
      if (next === sp) return;
      const w = begin(s);
      w.skills = s.skills.map((k) => (k.treeId === treeId ? next : k));
      if (treeId === 'push' || treeId === 'pull') w.game.counters.pushPullEvolutions += 1;
      w.game.counters.strengthEvolutions += 1;
      w.toasts.push({ text: `Skill evolved: ${treeId.toUpperCase()}`, tone: 'cyan' });
      await s.commit(w);
    },

    /** Kandu Trial: pass when ≥ 3 of 5 base-stat tests improve on the last test. Miss → repeat the last 2 weeks, no penalty. */
    submitJobChange: async (results) => {
      const s = get();
      const prev = s.kv.baseTests;
      const improved = Object.keys(BASE_TESTS).filter((k) => (results[k] ?? 0) > (prev[k] ?? 0)).length;
      const w = begin(s);
      w.kv = { ...s.kv, baseTests: { ...prev, ...results } };
      const pass = improved >= 3;
      if (pass) {
        w.game.phase += 1;
        w.game.jobChangeRetryAfter = undefined;
        award(w, 250, 'Kandu Trial', 'gate:g_job_kandu', 1);
        addGold(w, 150);
        w.overlays.push({ kind: 'message', title: `JOB CHANGE · PHASE ${w.game.phase}`, body: 'New gates unlocked. The System re-assesses your path.' });
      } else {
        const [y, m, d] = s.today.date.split('-').map(Number);
        const t = new Date(Date.UTC(y, m - 1, d + 14));
        w.game.jobChangeRetryAfter = t.toISOString().slice(0, 10);
        w.overlays.push({ kind: 'message', title: 'KANDU TRIAL', body: `${improved}/5 tests improved. Repeat the last 2 weeks and try again — no penalty.` });
      }
      await s.commit(w);
      return pass;
    },

    saveRun: async (run) => {
      set({ activeRun: run ?? undefined });
      await repo.putKV('activeRun', run);
    },

    dismissDouble: () => set({ pendingDouble: false }),
  };
}
