// Postpartum recovery actions: life stage, clearance, the custom baseline, sessions and the graduation test.
import { repo } from '@/db/repo';
import { applyCheck, applyGrad, gradDue, markSession, type PpCheck, type Postpartum } from '@/engine/postpartum';
import { emptySurvey, type LifeStage } from '@/engine/survey';
import type { Profile } from '@/engine/types';
import { award, begin, reverse } from '../work';
import type { GetFn, SetFn } from '../useHunter';

export const PP_SESSION_XP = 15;

export interface PostpartumActions {
  /** Change life stage (Settings). Postpartum needs the recovery details; pregnancy and postpartum switch on the safety flag. */
  setLifeStage: (stage: LifeStage, pp?: Postpartum) => Promise<void>;
  updatePostpartum: (patch: Partial<Postpartum>) => Promise<void>;
  savePpCheck: (c: PpCheck) => Promise<void>;
  /** Tick a session done (or undo it). +15 XP once per session per day. */
  togglePpSession: (id: string) => Promise<void>;
  takeGradTest: (passed: boolean) => Promise<void>;
}

export function postpartumActions(get: GetFn, set: SetFn): PostpartumActions {
  const save = async (patch: Partial<Profile>) => {
    const profile = { ...get().profile, ...patch };
    await repo.putProfile(profile);
    set({ profile });
  };
  const pp = () => get().profile.postpartum;
  return {
    setLifeStage: async (stage, next) => {
      const p = get().profile;
      const survey = { ...(p.survey ?? emptySurvey()), lifeStage: stage };
      await save({
        survey,
        postpartum: stage === 'postpartum' ? next ?? p.postpartum : p.postpartum,
        healthFlags: { ...p.healthFlags, pregnancy: stage !== 'none' },
      });
    },

    updatePostpartum: async (patch) => {
      const cur = pp();
      if (!cur) return;
      const next = { ...cur, ...patch };
      if (patch.cleared && !cur.cleared) next.clearedOn = get().today.date;
      // A finished baseline plus a new clearance starts the program.
      await save({ postpartum: next.check && !next.programStart ? applyCheck(next, next.check, get().today.date) : next });
    },

    savePpCheck: async (c) => {
      const cur = pp();
      if (!cur) return;
      await save({ postpartum: applyCheck(cur, c, get().today.date) });
    },

    togglePpSession: async (id) => {
      const cur = pp();
      if (!cur) return;
      const day = get().today.date;
      const next = markSession(cur, day, id);
      await save({ postpartum: next });
      const s = get();
      const w = begin(s);
      const key = `pp:${id}`;
      if (next.done?.[day]?.includes(id)) award(w, PP_SESSION_XP, 'recovery', key);
      else reverse(w, key);
      await s.commit(w);
    },

    takeGradTest: async (passed) => {
      const cur = pp();
      const s = get();
      if (!cur || !gradDue(cur, s.today.date)) return;
      await save({ postpartum: applyGrad(cur, s.today.date, passed) });
      const w = begin(get());
      w.overlays.push(passed
        ? { kind: 'message', title: 'RECOVERY COMPLETE', body: 'All five checks passed. You graduate to the full Hunter plan: Gates open and the Daily Quest follows your rank. Keep breathing out on effort.' }
        : { kind: 'message', title: 'NOT YET — AND THAT IS FINE', body: 'Weeks 3 and 4 repeat for 14 days, then you test again. Single-leg control and core tension are the focus. A pelvic floor physio can help a lot.' });
      await get().commit(w);
    },
  };
}
