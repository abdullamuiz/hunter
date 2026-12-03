import { beforeEach, describe, expect, it } from 'vitest';
import { useHunter } from '@/store/useHunter';
import { advance, fillDailyQuest, freshStore, onboarding, setTime } from './helpers';
import { db } from '@/db/schema';

const S = () => useHunter.getState();

describe('store + Dexie integration', () => {
  beforeEach(async () => {
    await freshStore('2026-12-05T09:00:00'); // Saturday
  });

  it('starts blank on first run: no personal data, onboarding pending', () => {
    expect(S().profile).toMatchObject({ hunterName: '', heightCm: 0, startWeightKg: 0, startWaistCm: 0, goalWeightKg: 0, why: '' });
    expect(Object.values(S().profile.healthFlags).filter((v) => v === true)).toEqual([]);
    expect(S().profile.onboardingDone).toBe(false);
    expect(S().game.rank).toBe('E');
    expect(S().habits).toHaveLength(6);
  });

  it('onboarding sets starting steps from the base-stat test', async () => {
    await S().completeOnboarding(onboarding);
    expect(S().profile.onboardingDone).toBe(true);
    expect(S().skills.find((k) => k.treeId === 'push')!.currentStepId).toBe('incline_pushup_high');
    expect(S().game.programStartDate).toBe('2026-12-05');
  });

  it('claim → reload → state persists', async () => {
    await S().completeOnboarding(onboarding);
    await fillDailyQuest();
    expect(await S().claimDailyQuest()).toBe(true);
    const after = { ...S().game };
    expect(after.streak).toBe(1);
    expect(after.statPoints).toBe(3);
    expect(after.shields).toBe(2);
    expect(after.gold).toBeGreaterThanOrEqual(40);
    expect(S().overlays.some((o) => o.kind === 'questComplete')).toBe(true);
    await S().reload();
    expect(S().today.dailyQuest.claimed).toBe(true);
    expect(S().game.streak).toBe(1);
    expect(S().game.gold).toBe(after.gold);
    expect(await S().claimDailyQuest()).toBe(false); // once per day
  });

  it('rollover across simulated days: miss → shield → back-to-back break + Penalty Zone', async () => {
    await S().completeOnboarding(onboarding);
    await fillDailyQuest();
    await S().claimDailyQuest(); // streak 1, shields 2
    setTime('2026-12-07T09:00:00'); // Sun 6th missed, now Monday
    await S().tick();
    expect(S().game.streak).toBe(1);
    expect(S().game.shields).toBe(1);
    expect(S().today.penalty.active).toBe(true);
    setTime('2026-12-08T09:00:00'); // Monday missed too
    await S().tick();
    expect(S().game.streak).toBe(0);
    expect(S().today.date).toBe('2026-12-08');
  });

  it('penalty locks the claim until survived, then grants +3 stat points', async () => {
    await S().completeOnboarding(onboarding);
    setTime('2026-12-06T09:00:00');
    await S().tick();
    expect(S().today.penalty.active).toBe(true);
    await fillDailyQuest();
    expect(await S().claimDailyQuest()).toBe(false);
    await S().enterPenalty();
    advance(14 * 60_000);
    expect(await S().survivePenalty()).toBe(false);
    advance(60_000);
    const pts = S().game.statPoints;
    expect(await S().survivePenalty()).toBe(true);
    expect(S().game.statPoints).toBe(pts + 3);
    expect(S().game.shields).toBe(0); // shield used by the miss; survival grants no recovery
    expect(await S().claimDailyQuest()).toBe(true);
  });

  it('water: target before 17:00 → HYDRATED, hydration day counted, cap at target + 8', async () => {
    await S().completeOnboarding(onboarding);
    for (let i = 0; i < 12; i++) await S().addCup();
    expect(S().today.hydratedBuff).toBe(true);
    expect(S().game.counters.hydroDays).toBe(1);
    for (let i = 0; i < 10; i++) await S().addCup();
    expect(S().today.cups).toBe(20);
    await S().removeCup();
    expect(S().today.cups).toBe(19);
  });

  it('fasting water gate: stages pay only once 4 cups are logged during the fast', async () => {
    await S().completeOnboarding(onboarding);
    setTime('2026-12-05T20:30:00');
    await S().tick(); // auto-start at 20:00
    expect(S().activeFast?.startedAt).toBeDefined();
    setTime('2026-12-06T09:00:00'); // 13 h (rolls over to Sunday too)
    await S().tick();
    const xp0 = S().game.totalXp;
    for (let i = 0; i < 3; i++) await S().addCup();
    const xp3 = S().game.totalXp;
    await S().addCup();
    expect(S().game.totalXp - xp3).toBeGreaterThanOrEqual(20 + 5); // stage I + cup
    expect(S().activeFast!.stagesAwarded).toEqual([12]);
    expect(xp3 - xp0).toBe(15);
  });

  it('journal XP once per day', async () => {
    await S().completeOnboarding(onboarding);
    const j = { energy: 4, mood: 4, kneePain: 1, thighTingling: 1, win: 'walked', tomorrow: 'gate' };
    await S().saveJournal(j);
    const xp = S().game.totalXp;
    await S().saveJournal({ ...j, win: 'edited' });
    expect(S().game.totalXp).toBe(xp);
    expect(S().game.counters.journals).toBe(1);
    expect(S().journals[0].win).toBe('edited');
  });

  it('weight log damages the boss and can defeat it', async () => {
    await S().completeOnboarding(onboarding);
    await S().logBody({ weightKg: 84.8 });
    expect(S().game.bossIndex).toBe(1);
    expect(S().overlays.some((o) => o.kind === 'bossDefeated')).toBe(true);
  });

  it('rank-up overlay from real results (D: weight + 14-day streak + phase 1)', async () => {
    await S().completeOnboarding(onboarding);
    useHunter.setState({ game: { ...S().game, streak: 14, bestStreak: 14, phase: 2 } });
    await S().logBody({ weightKg: 81.5 });
    expect(S().game.rank).toBe('D');
    expect(S().overlays.some((o) => o.kind === 'reassessment' && o.rank === 'D')).toBe(true);
  });

  it('buying and using a rest pass excuses the day (max 1 per week)', async () => {
    await S().completeOnboarding(onboarding);
    useHunter.setState({ game: { ...S().game, gold: 2000 } });
    expect((await S().buy('rest_pass')).ok).toBe(true);
    expect((await S().buy('rest_pass')).ok).toBe(true);
    const [a, b] = S().inventory.filter((i) => i.itemId === 'rest_pass');
    expect((await S().useItem(a.id!)).ok).toBe(true);
    expect(S().today.dailyQuest.excused).toBe(true);
    setTime('2026-12-06T09:00:00');
    await S().tick();
    expect(S().today.penalty.active).toBe(false);
    expect((await S().useItem(b.id!)).ok).toBe(false); // same week
  });

  it('backup export → wipe → import round-trips', async () => {
    await S().completeOnboarding(onboarding);
    await fillDailyQuest();
    await S().claimDailyQuest();
    const backup = await S().exportBackup();
    expect(backup.schemaVersion).toBe(2);
    await S().resetAll();
    expect(S().profile.onboardingDone).toBe(false);
    await S().importBackup(backup);
    expect(S().profile.onboardingDone).toBe(true);
    expect(S().today.dailyQuest.claimed).toBe(true);
    expect(await db.days.count()).toBeGreaterThan(0);
  });

  it('gate clear grants rewards once per day and records the session', async () => {
    await S().completeOnboarding(onboarding);
    const run = { gateId: 'g_e_artificial_beach', startedAt: Date.now(), missions: [{ exerciseId: 'incline_pushup_high', treeId: 'push', sets: [{ reps: 15 }, { reps: 15 }, { reps: 15 }] }], finisherKm: 1 };
    const r1 = await S().completeGate(run);
    expect(r1.rewarded).toBe(true);
    expect(S().game.counters.gates).toBe(1);
    expect(S().today.dailyQuest.walk).toBe(1);
    const r2 = await S().completeGate(run);
    expect(r2.rewarded).toBe(false);
    expect(S().sessions).toHaveLength(2);
  });
});

describe('profile photo privacy', () => {
  it('never queues the uploaded photo for cloud sync', async () => {
    const { profileForCloud } = await import('@/db/repo');
    const p = { ...useHunter.getState().profile, avatarPhoto: 'data:image/jpeg;base64,xx', username: 'muiz' };
    const out = profileForCloud(p);
    expect(out.avatarPhoto).toBeUndefined();
    expect(out.username).toBe('muiz');
    expect(p.avatarPhoto).toBeDefined();
  });
});
