// Daily Quest session timer, the after-session rating, and the hunter's easier/harder move choice.
import { repo } from '@/db/repo';
import { now } from '@/lib/clock';
import { endSession, feedback, shiftLevel, startSession, strengthDone, toggleRest, type Feel } from '@/engine/questSession';
import { begin } from '../work';
import { dqItems } from '../selectors';
import type { GetFn, SetFn } from '../useHunter';

export interface SessionActions {
  startQuestSession: () => Promise<void>;
  /** Work ↔ rest. */
  toggleQuestRest: () => Promise<void>;
  endQuestSession: () => Promise<void>;
  /** Rate the finished session; logs it for the easy/hard trend. */
  rateQuestSession: (feel: Feel) => Promise<void>;
  /** Shift every Daily Quest move one step easier (-1) or harder (+1). Targets do not change. */
  shiftQuestLevel: (delta: 1 | -1) => Promise<void>;
}

export function sessionActions(get: GetFn, set: SetFn): SessionActions {
  const write = async (fn: (dq: ReturnType<GetFn>['today']['dailyQuest']) => void) => {
    const s = get();
    const w = begin(s);
    fn(w.today.dailyQuest);
    await s.commit(w);
  };
  return {
    startQuestSession: () => write((dq) => { dq.session = startSession(now()); }),
    toggleQuestRest: () => write((dq) => { if (dq.session) dq.session = toggleRest(dq.session, now()); }),
    endQuestSession: () => write((dq) => { if (dq.session) dq.session = endSession(dq.session, now()); }),
    rateQuestSession: async (feel) => {
      const s = get();
      const ses = s.today.dailyQuest.session;
      if (!ses || ses.state !== 'done' || ses.feel) return;
      const log = s.kv.questSessions ?? [];
      const fb = feedback(ses, dqItems(s.snapshot()), s.today.dailyQuest, feel, log);
      const w = begin(s);
      w.today.dailyQuest.session = { ...ses, feel };
      w.kv = { ...s.kv, questSessions: [...log, { date: s.today.date, workMs: ses.workMs, restMs: ses.restMs, rests: ses.rests, done: strengthDone(dqItems(s.snapshot()), s.today.dailyQuest), feel, verdict: fb.verdict }].slice(-14) };
      await s.commit(w);
    },
    shiftQuestLevel: async (delta) => {
      const profile = { ...get().profile, questLevel: shiftLevel(get().profile.questLevel, delta) };
      await repo.putProfile(profile);
      set({ profile });
      get().toast(delta > 0 ? 'Harder moves from now on. Same targets.' : 'Easier moves from now on. Same targets.', 'teal');
    },
  };
}
