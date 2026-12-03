// Penalty Marks actions: the optional Penalty Quest that clears one pending mark.
import { clearMark, markCount } from '@/engine/marks';
import { activatePenalty, canSurvive, startPenalty } from '@/engine/penalty';
import { now } from '@/lib/clock';
import { inRecovery, jointActive, kneePainNow } from '../selectors';
import { begin, type Work } from '../work';
import type { GetFn, SetFn } from '../useHunter';

export interface MarkActions {
  /** Start a 15-min walk (or 10-min mobility) to clear one mark. Never locks the Daily Quest. */
  startMarkQuest: () => Promise<void>;
  surviveMarkQuest: () => Promise<boolean>;
}

/** Clear one mark on a work object, with the right System message. */
export function applyMarkClear(w: Work, how: string): void {
  if (!w.game.marks || w.game.marks.count <= 0) return;
  const r = clearMark(w.game.marks);
  w.game = { ...w.game, marks: r.marks, gold: w.game.gold + r.released };
  if (r.marks.count === 0) {
    w.overlays.push({ kind: 'message', title: 'SEAL BROKEN', body: `${how}. Every Penalty Mark is cleared.${r.released ? ` +${r.released} sealed gold released.` : ''} WEAKENED removed: XP is back to normal. Falling is allowed. Staying down is not.` });
  } else {
    w.toasts.push({ text: `${how}: one Penalty Mark cleared. ${r.marks.count} left.`, tone: 'teal' });
  }
}

export function markActions(get: GetFn, _set: SetFn): MarkActions {
  return {
    startMarkQuest: async () => {
      const s = get();
      if (markCount(s.game.marks) === 0 || s.today.penalty.active || s.today.markQuest?.startedAt !== undefined) return;
      const w = begin(s);
      const snap = s.snapshot();
      w.today.markQuest = startPenalty(activatePenalty(kneePainNow(snap), jointActive(snap) || inRecovery(snap.profile, snap.today.date)), now());
      await s.commit(w);
    },

    surviveMarkQuest: async () => {
      const s = get();
      const q = s.today.markQuest;
      if (!q || !canSurvive(q, now())) return false;
      const w = begin(s);
      w.today.markQuest = { ...q, active: false, done: true };
      w.game.counters.penaltiesSurvived += 1;
      applyMarkClear(w, 'Penalty Quest survived');
      await s.commit(w);
      return true;
    },
  };
}
