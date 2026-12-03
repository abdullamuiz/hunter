import { beforeEach, describe, expect, it } from 'vitest';
import { useHunter } from '@/store/useHunter';
import { dqItems, inRecovery, kcalTarget } from '@/store/selectors';
import { emptySurvey, type SurveyAnswers } from '@/engine/survey';
import { newPostpartum, type PpCheck } from '@/engine/postpartum';
import { toPublicCard } from '@/cloud/publicCard';
import { freshStore, onboarding } from './helpers';

const S = () => useHunter.getState();
const DAY = '2026-12-05';
const survey: SurveyAnswers = {
  ...emptySurvey(), mainGoal: 'lose', exercise: 'never', stairs: 'veryOut', walks: 'rarely', bestShape: 'never',
  breakfast: 'skip', lunch: '12to14', dinner: '18to20', water: 'two', diet: 'vegetarian',
};
const check: PpCheck = { gap: 'lt2', tension: 'firm', symptoms: [], walkMin: 20, bridges: 12, sidePlankSec: 15, balanceSec: 15 };

describe('survey onboarding (store)', () => {
  beforeEach(async () => { await freshStore(`${DAY}T09:00:00`); });

  it('saves the answers privately and starts the schedule from them', async () => {
    await S().completeOnboarding({ ...onboarding, healthFlags: { ...onboarding.healthFlags, gout: false }, survey });
    expect(S().profile.survey?.diet).toBe('vegetarian');
    expect(S().settings.eatWindow).toEqual({ start: '12:00', end: '20:00' });
    expect(S().settings.cutoff).toBe('20:00');
    expect(S().settings.hydroTargetRest).toBe(8);
  });

  it('a beginner never gets a Placement Trial above E from the survey', async () => {
    await S().completeOnboarding({ ...onboarding, startWeightKg: 60, goalWeightKg: 58, startWaistCm: 70, survey,
      baseline: { mode: 'home', rounds: 12, extraReps: 0, picks: [{ id: 'pushup', reps: 15 }, { id: 'squat', reps: 20 }, { id: 'situp', reps: 15 }] } });
    expect(S().game.placement).toBeUndefined();
    expect(S().game.rank).toBe('E');
  });

  it('never puts survey or postpartum data on the public card', async () => {
    await S().completeOnboarding({ ...onboarding, survey: { ...survey, lifeStage: 'postpartum' }, postpartum: newPostpartum(DAY, 3) });
    const s = S();
    const card = JSON.stringify(toPublicCard({ profile: s.profile, game: s.game, habits: s.habits, claimedToday: false, skillWeb: {}, avg7: null, journey: { start: 90, goal: 70 } as never, ownedItems: [], guildIds: [], now: 0 }));
    expect(card).not.toMatch(/survey|postpartum|vegetarian|deliveredOn/);
  });
});

describe('postpartum recovery (store)', () => {
  beforeEach(async () => {
    await freshStore(`${DAY}T09:00:00`);
    await S().completeOnboarding({ ...onboarding, sex: 'female', survey: { ...survey, lifeStage: 'postpartum' }, postpartum: newPostpartum(DAY, 1) });
  });

  it('before clearance the Daily Quest is gentle and timed, and the penalty is seated mobility', async () => {
    expect(inRecovery(S().profile, S().today.date)).toBe(true);
    expect(dqItems(S().snapshot()).every((i) => i.unit === 'min')).toBe(true);
    expect(S().profile.healthFlags.pregnancy).toBe(true);
  });

  it('recovery walk minutes never count as kilometres, and body targets leave the System lines', async () => {
    const km = S().game.counters.km;
    await S().addCounter('walk', 10);
    expect(S().today.dailyQuest.walk).toBe(10);
    expect(S().game.counters.km).toBe(km);
    const { systemLines } = await import('@/lib/systemLines');
    expect(systemLines(S()).some((l) => /kg|cm/.test(l.text) && l.tag === 'RANK')).toBe(false);
  });

  it('clearance + baseline start the 28 days; sessions earn XP once', async () => {
    await S().updatePostpartum({ deliveredOn: newPostpartum(DAY, 3).deliveredOn });
    await S().savePpCheck(check);
    expect(S().profile.postpartum?.programStart).toBeUndefined();
    await S().updatePostpartum({ cleared: true });
    expect(S().profile.postpartum?.programStart).toBe(DAY);
    expect(dqItems(S().snapshot())[0].label).toBe('Wall or counter push-ups');
    const xp = S().game.totalXp;
    await S().togglePpSession('workout-A');
    expect(S().game.totalXp).toBeGreaterThan(xp);
    await S().togglePpSession('workout-A');
    expect(S().game.totalXp).toBe(xp);
  });

  it('breastfeeding raises the calorie floor', async () => {
    await S().updatePostpartum({ breastfeeding: true });
    expect(kcalTarget(S().profile, 55)).toBeGreaterThanOrEqual(1800);
  });

  it('back to "none" in Settings ends recovery mode', async () => {
    await S().setLifeStage('none');
    expect(inRecovery(S().profile, S().today.date)).toBe(false);
    expect(S().profile.healthFlags.pregnancy).toBe(false);
  });
});

describe('quest session (store)', () => {
  beforeEach(async () => {
    await freshStore(`${DAY}T09:00:00`);
    await S().completeOnboarding({ ...onboarding, survey });
  });
  it('times a session, ends it on claim, logs the rating and applies harder moves', async () => {
    await S().startQuestSession();
    expect(S().today.dailyQuest.session?.state).toBe('work');
    await S().toggleQuestRest();
    expect(S().today.dailyQuest.session?.rests).toBe(1);
    await S().toggleQuestRest();
    for (const i of dqItems(S().snapshot())) await S().addCounter(i.key, i.target);
    await S().claimDailyQuest();
    expect(S().today.dailyQuest.session?.state).toBe('done');
    await S().rateQuestSession('easy');
    expect(S().kv.questSessions?.at(-1)?.feel).toBe('easy');
    await S().shiftQuestLevel(1);
    expect(dqItems(S().snapshot())[0].label).toBe('Push-ups');
    expect(dqItems(S().snapshot())[0].target).toBe(30);
  });
});
