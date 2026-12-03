import { describe, expect, it } from 'vitest';
import { clearMark, effortMet, emptyMarks, finalizeMarksDay, MAX_MARKS, sealGold, sealedTotal } from './marks';
import type { DailyQuestProgress } from './types';

const p = (v: Partial<DailyQuestProgress>): DailyQuestProgress => ({ push: 0, core: 0, legs: 0, walk: 0, claimed: false, excused: false, substitutions: [], ...v });

describe('penalty marks', () => {
  it('an unsurvived Penalty Zone becomes a mark, capped at 3', () => {
    let m = emptyMarks();
    for (let i = 0; i < 5; i++) m = finalizeMarksDay(m, `2026-12-0${i + 1}`, { counted: false, penaltyUnsurvived: true }).marks;
    expect(m.count).toBe(MAX_MARKS);
  });

  it('three claimed days in a row clear a mark and release sealed gold when none are left', () => {
    let m = { ...emptyMarks(), count: 1 };
    m = sealGold(m, 40, '2026-12-01');
    m = sealGold(m, 60, '2026-12-02');
    expect(sealedTotal(m)).toBe(100);
    let released = 0;
    for (const d of ['2026-12-02', '2026-12-03', '2026-12-04']) {
      const r = finalizeMarksDay(m, d, { counted: true, penaltyUnsurvived: false });
      m = r.marks; released += r.released;
    }
    expect(m.count).toBe(0);
    expect(released).toBe(100);
    expect(m.sealed).toHaveLength(0);
  });

  it('a missed day resets redemption', () => {
    let m = { ...emptyMarks(), count: 1, redemption: 2 };
    m = finalizeMarksDay(m, '2026-12-03', { counted: false, penaltyUnsurvived: false }).marks;
    expect(m.redemption).toBe(0);
    expect(m.count).toBe(1);
  });

  it('sealed gold older than 7 days is lost', () => {
    let m = sealGold({ ...emptyMarks(), count: 2 }, 50, '2026-12-01');
    const r = finalizeMarksDay(m, '2026-12-07', { counted: false, penaltyUnsurvived: false });
    expect(r.events.some((e) => e.type === 'sealExpired' && e.lost === 50)).toBe(true);
    m = r.marks;
    expect(m.sealed).toHaveLength(0);
  });

  it('clearing one of two marks keeps the vault sealed', () => {
    const m = sealGold({ ...emptyMarks(), count: 2 }, 30, '2026-12-01');
    const r = clearMark(m);
    expect(r.marks.count).toBe(1);
    expect(r.released).toBe(0);
    expect(sealedTotal(r.marks)).toBe(30);
  });

  it('extra effort needs 150 % on every item', () => {
    const t = [{ key: 'push' as const, target: 30 }, { key: 'walk' as const, target: 3 }];
    expect(effortMet(p({ push: 45, walk: 4.5 }), t)).toBe(true);
    expect(effortMet(p({ push: 44, walk: 4.5 }), t)).toBe(false);
  });
});
