import { repo } from '@/db/repo';
import { fastCapHours, fastingOff } from '@/engine/healthFlags';
import { addCupToFast, autoStartAt, endFast, evaluateStages, markAwarded, startFast } from '@/engine/fasting';
import { addCup, removeCup } from '@/engine/hydration';
import { isAfterCutoff, localMinutes } from '@/engine/time';
import type { Fast } from '@/engine/types';
import { now } from '@/lib/clock';
import { g1Active, mults, todayCupTarget } from '../selectors';
import { award, begin, reverse, type Work } from '../work';
import type { GetFn, SetFn } from '../useHunter';

export interface VitalsActions {
  addCup: () => Promise<void>;
  removeCup: () => Promise<void>;
  setTrainingDay: (on: boolean) => Promise<void>;
  toggleMealTag: (tag: string) => Promise<void>;
  lastBite: () => Promise<void>;
  breakFast: () => Promise<void>;
  hungerSos: () => Promise<void>;
  checkFast: () => Promise<void>;
}

export function vitalsActions(get: GetFn, set: SetFn): VitalsActions {
  async function saveFast(f: Fast) {
    const id = await repo.putFast(f);
    const saved = { ...f, id };
    const s = get();
    const fasts = [saved, ...s.fasts.filter((x) => x.id !== id)].sort((a, b) => b.startedAt - a.startedAt).slice(0, 14);
    set({ fasts, activeFast: saved.endedAt ? undefined : saved });
    return saved;
  }

  /** Pay due fasting stages (water condition, G1 pause) into a work object. */
  function payStages(w: Work, f: Fast, t: number): Fast {
    const s = get();
    const cap = fastCapHours(s.profile.healthFlags);
    const ev = evaluateStages(f, t, g1Active(s.snapshot()));
    if (cap !== null) ev.award = ev.award.filter((st) => st.h <= cap);
    if (!ev.award.length) return f;
    for (const st of ev.award) award(w, st.xp, st.name, null, mults(s.snapshot()).xp);
    return markAwarded(f, ev.award);
  }

  async function finish(by: 'break' | 'sos') {
    const s = get();
    const f = s.activeFast;
    if (!f) return;
    const t = now();
    const w = begin(s);
    const paid = payStages(w, f, t);
    const r = endFast(paid, t, by, s.settings.eatWindow);
    if (r.windowBonusXp) award(w, r.windowBonusXp, 'Broke fast in the window', null, mults(s.snapshot()).xp);
    if (r.clean) w.game.counters.cleanFasts += 1;
    if (by === 'sos') w.toasts.push({ text: 'Hunger SOS: 1 date or 1 boiled egg + water. No penalty — earned XP kept.', tone: 'violet' });
    await saveFast(r.fast);
    w.kv = { ...s.kv, lastFoodAt: t };
    await get().commit(w);
  }

  return {
    addCup: async () => {
      const s = get();
      const target = todayCupTarget(s.snapshot());
      const t = now();
      const r = addCup(s.today.cups, target, localMinutes(t), s.today.hydratedBuff);
      if (r.capped) {
        s.toast(r.message ?? "That's plenty.", 'cyan');
        return;
      }
      const w = begin(s);
      w.today.cups = r.cups;
      const m = mults(s.snapshot()).xp;
      if (r.xp) award(w, r.xp, 'Water', `cup:${r.cups}`, m);
      if (r.targetBonus) {
        award(w, r.targetBonus, 'Water target', 'cup:target', m);
        if (w.today.xpAwarded['hydro:day'] === undefined) {
          w.today.xpAwarded['hydro:day'] = 0;
          w.game.counters.hydroDays += 1;
        }
      }
      if (r.hydratedBuff) {
        w.today.hydratedBuff = true;
        w.toasts.push({ text: 'BUFF: HYDRATED · +10% XP today', tone: 'teal' });
      }
      if (s.activeFast && !s.activeFast.endedAt) {
        const f = payStages(w, addCupToFast(s.activeFast), t);
        await saveFast(f);
      }
      await get().commit(w);
    },

    removeCup: async () => {
      const s = get();
      const r = removeCup(s.today.cups, todayCupTarget(s.snapshot()));
      const w = begin(s);
      w.today.cups = r.cups;
      for (const k of r.reverseKeys) reverse(w, k);
      if (s.activeFast && !s.activeFast.endedAt && s.activeFast.cupsDuring > 0)
        await saveFast({ ...s.activeFast, cupsDuring: s.activeFast.cupsDuring - 1 });
      await s.commit(w);
    },

    setTrainingDay: async (on) => {
      const s = get();
      const w = begin(s);
      w.today.trainingDay = on;
      await s.commit(w);
    },

    toggleMealTag: async (tag) => {
      const s = get();
      const w = begin(s);
      w.today.mealTags = s.today.mealTags.includes(tag) ? s.today.mealTags.filter((x) => x !== tag) : [...s.today.mealTags, tag];
      await s.commit(w);
    },

    /** "Last bite": start a fast now. Eating after the cut-off ends the running fast without its stealth XP. */
    lastBite: async () => {
      const s = get();
      const t = now();
      if (fastingOff(s.profile.healthFlags)) {
        await get().commit({ ...begin(s), kv: { ...s.kv, lastFoodAt: t } });
        return;
      }
      const w = begin(s);
      if (s.activeFast && !s.activeFast.endedAt) {
        if (!isAfterCutoff(t, s.settings.cutoff)) return;
        const r = endFast(s.activeFast, t, 'late_food', s.settings.eatWindow);
        if (r.reverseXp) {
          w.game.xp = Math.max(0, w.game.xp - r.reverseXp);
          w.game.totalXp = Math.max(0, w.game.totalXp - r.reverseXp);
        }
        w.toasts.push({ text: 'Food after 20:00 — the Stealth timer resets.', tone: 'violet' });
        await saveFast(r.fast);
      }
      await saveFast(startFast(t));
      w.kv = { ...s.kv, lastFoodAt: t };
      await get().commit(w);
    },

    breakFast: () => finish('break'),
    hungerSos: () => finish('sos'),

    checkFast: async () => {
      const s = get();
      if (!s.ready || !s.profile.onboardingDone || fastingOff(s.profile.healthFlags)) return;
      const t = now();
      const start = autoStartAt(t, s.settings.cutoff, s.activeFast ?? s.fasts[0], s.kv.lastFoodAt);
      if (start !== null) {
        await saveFast(startFast(start));
        return;
      }
      const f = s.activeFast;
      if (!f || f.endedAt) return;
      const w = begin(s);
      const paid = payStages(w, f, t);
      if (paid !== f) {
        await saveFast(paid);
        await get().commit(w);
      }
    },
  };
}
