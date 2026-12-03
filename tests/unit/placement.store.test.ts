import { beforeEach, describe, expect, it } from 'vitest';
import { useHunter } from '@/store/useHunter';
import { fillDailyQuest, freshStore, onboarding, setTime } from './helpers';

const S = () => useHunter.getState();
const fitTests = { push: 30, pushFloor: 20, pull: 18, squat: 50, splitSquat: 12, hinge: 30, core: 90, hollow: 30, walk1k: 10 };
const fit = { ...onboarding, heightCm: 178, startWeightKg: 75, goalWeightKg: 72, startWaistCm: 80, startNeckCm: 38, startHipCm: 95, age: 30, goalType: 'recomp' as const,
  healthFlags: { gout: false, knee: false, nerve: false, other: '' }, baseTests: fitTests };
const day = (n: number) => `2026-12-${String(5 + n).padStart(2, '0')}`;

async function liveDay(n: number) {
  setTime(`${day(n)}T09:00:00`);
  await S().tick();
  await S().logBody({ weightKg: 75, ...(n === 1 ? { waistCm: 80, neckCm: 38, hipCm: 95 } : {}) });
  await fillDailyQuest();
  await S().claimDailyQuest();
}

describe('placement trial (store)', () => {
  beforeEach(async () => { await freshStore('2026-12-05T09:00:00'); });

  it('Muiz-like numbers start at E with no trial', async () => {
    await S().completeOnboarding(onboarding);
    expect(S().game.placement).toBeUndefined();
  });

  it('a fit hunter is observed for 7 days, retests in the app, then is placed at C with no XP', async () => {
    await S().completeOnboarding(fit);
    expect(S().game.placement).toMatchObject({ status: 'trial', estimate: 'C' });
    expect(S().game.rank).toBe('E');
    for (let n = 0; n < 4; n++) await liveDay(n);
    await S().retestPlacement(fitTests);
    expect(S().game.placement!.retest).toBeUndefined(); // day 4: too early
    await liveDay(4);
    await S().retestPlacement(fitTests);
    expect(S().game.placement!.retest).toBeDefined();
    await liveDay(5);
    await S().finishPlacement();
    expect(S().game.rank).toBe('E'); // day 6: not yet
    await liveDay(6);
    const xp = S().game.totalXp;
    await S().finishPlacement();
    expect(S().game.rank).toBe('C');
    expect(S().game.placement).toMatchObject({ status: 'done', result: 'C' });
    expect(S().game.totalXp).toBe(xp);
    expect(S().overlays.some((o) => o.kind === 'message' && o.title === 'PLACEMENT COMPLETE')).toBe(true);
  });

  it('weaker retest results place lower (observed beats claimed)', async () => {
    await S().completeOnboarding(fit);
    for (let n = 0; n < 7; n++) {
      await liveDay(n);
      if (n === 4) await S().retestPlacement({ ...fitTests, pushFloor: 6, splitSquat: 4 });
    }
    await S().finishPlacement();
    expect(S().game.rank).toBe('D');
  });

  it('the trial closes at E after 14 days without the evidence', async () => {
    await S().completeOnboarding(fit);
    setTime(`${day(14)}T09:00:00`);
    await S().tick();
    expect(S().game.placement).toMatchObject({ status: 'done', result: 'E' });
    expect(S().game.rank).toBe('E');
  });
});
