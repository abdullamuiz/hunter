import { repo } from '@/db/repo';
import { allocate } from '@/engine/attributes';
import type { AttrId, BodyEntry } from '@/engine/types';
import { avgs } from '../selectors';
import { regenerated } from '@/engine/bosses';
import { begin } from '../work';
import type { GetFn, SetFn } from '../useHunter';

export interface BodyActions {
  logBody: (e: Omit<BodyEntry, 'date' | 'id'>) => Promise<void>;
  allocatePoint: (id: AttrId) => Promise<void>;
}

export function bodyActions(get: GetFn, set: SetFn): BodyActions {
  return {
    logBody: async (e) => {
      const s = get();
      if (e.weightKg === undefined && e.waistCm === undefined && e.neckCm === undefined && e.hipCm === undefined && !e.scan) return;
      const entry: BodyEntry = { ...e, date: s.today.date };
      const before = avgs(s.snapshot()).avg7;
      const id = await repo.addBody(entry);
      set({ body: [...s.body, { ...entry, id }] });
      const s2 = get();
      const w = begin(s2);
      const after = avgs(s2.snapshot()).avg7;
      if (e.weightKg !== undefined && regenerated(after, before)) w.toasts.push({ text: 'The boss regenerated a little. Keep walking — averages win.', tone: 'red' });
      await s2.commit(w);
    },

    allocatePoint: async (id) => {
      const s = get();
      const r = allocate(s.game.statPoints, s.game.focus, id);
      if (!r) return;
      const w = begin(s);
      w.game.statPoints = r.statPoints;
      w.game.focus = r.focus;
      await s.commit(w);
    },
  };
}
