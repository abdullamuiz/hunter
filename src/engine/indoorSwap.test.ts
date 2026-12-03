import { describe, expect, it } from 'vitest';
import { questItems, NO_FLAGS } from './dailyQuest';
import { cardioIdeas, planSwap, walkEnergyLeft, withSwap } from './indoorSwap';

const E = questItems('E', NO_FLAGS); // 30 push, 180 s core, 40 legs, 3 km walk

describe('indoor swap', () => {
  it('cardio only: a 3 km brisk walk ≈ 35 minutes of indoor cardio', () => {
    expect(walkEnergyLeft(E, 0)).toBeCloseTo(136.8, 1);
    expect(planSwap(E, 0, [])).toMatchObject({ mode: 'cardio', minutes: 35, extra: {} });
  });
  it('km already walked count', () => expect(planSwap(E, 2, []).minutes).toBe(12));
  it('walk already done → nothing to swap', () => expect(planSwap(E, 3, []).minutes).toBe(0));
  it('more reps: +50% on picked moves, cardio shortened by exactly their energy', () => {
    const p = planSwap(E, 0, ['push', 'legs']);
    expect(p.extra).toEqual({ push: 15, legs: 20 });
    expect(p.minutes).toBe(Math.ceil((136.8 - 15 * 0.33 - 20 * 0.21) / 4));
    expect(p.minutes).toBeLessThan(35);
    expect(p.minutes).toBeGreaterThanOrEqual(5);
  });
  it('holds add seconds', () => expect(planSwap(E, 0, ['core']).extra).toEqual({ core: 90 }));
  it('runs cost more energy per km than walks', () => {
    expect(planSwap(questItems('A', NO_FLAGS), 0, []).minutes).toBeGreaterThan(planSwap(questItems('C', NO_FLAGS), 0, []).minutes);
  });
  it('swapped items: walk becomes minutes, picked moves gain their extra', () => {
    const it = withSwap(E, planSwap(E, 0, ['legs']));
    expect(it.find((i) => i.key === 'walk')).toMatchObject({ label: 'Indoor cardio', unit: 'min' });
    expect(it.find((i) => i.key === 'legs')!.target).toBe(60);
    expect(it.find((i) => i.key === 'push')!.target).toBe(30);
  });
  it('cardio ideas: no jumping for knees, gout or BMI 30+, no stairs for knees', () => {
    const ids = (o: Parameters<typeof cardioIdeas>[0]) => cardioIdeas(o).map((c) => c.id);
    expect(ids({ bmi: 24, knee: false, gout: false })).toContain('jacks');
    expect(ids({ bmi: 33, knee: false, gout: false })).not.toContain('jacks');
    expect(ids({ bmi: 24, knee: true, gout: false })).not.toContain('stairs');
    expect(ids({ bmi: 24, knee: true, gout: false })).toContain('march');
  });
});
