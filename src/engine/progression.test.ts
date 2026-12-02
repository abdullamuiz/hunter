import { describe, expect, it } from 'vitest';
import { evaluateRank, hunterTitle, journeyPct, rankDef, requirementStatus, waistThreshold, weightThreshold, type Journey, type RankInputs } from './ranks';
import { avgOver, currentSideBoss, defeatedFrom, mainBossView, regenerated, scaledMainBosses, sideBossDamage, sevenDayAvg } from './bosses';
import { calendarPhase, defaultSkillProgress, evolve, fillTemplate, isDeloadWeek, jobChangeDue, prescribedStep, programWeek, registerSession, startingStep, templateFor, trackFor, treeSteps } from './program';
import { canLeave, canSkipRest, findGate, gateRewards, gateStatus, gateWindow, isDungeonBreak, rollDoubleDungeon, type GateCtx } from './gates';
import { allocate, attrValue, baseAttr, focusEffect } from './attributes';
import { skillWebNodes } from './skillWeb';
import { allShopItems, canBuy, canUse } from './shop';
import { emptyCounters } from './types';
import { mulberry32 } from './loot';
import { SHOP } from '@/data';

const J: Journey = { startWeightKg: 86, goalWeightKg: 58, startWaistCm: 102.7, goalWaistCm: 80, goalType: 'lose' };
const base: RankInputs = {
  onboarding: true, avg7: 86, waist: 102.7, vfl: 13, streak: 0, bestStreak: 0, phaseCompleted: 0,
  stepByTree: { push: 'wall_pushup', squat: 'box_squat' }, skillsAchieved: [], dqRankSCompleted: 0, monthsAtS: 0, secondSkill: false, continuousRunKm: 0,
};

describe('ranks', () => {
  it('journey thresholds for Muiz ≈ 81.8 / 76.8 / 70.6 / 64.2 / 58', () => {
    expect(['D', 'C', 'B', 'A', 'S'].map((r) => weightThreshold(r as never, J))).toEqual([81.8, 76.8, 70.6, 64.2, 58]);
  });
  it('waist thresholds scale toward the goal waist', () => {
    expect(waistThreshold('S', J)).toBe(80);
    expect(waistThreshold('C', J)).toBeCloseTo(95.2, 1);
  });
  it('D needs weight AND 14-day streak AND phase 1', () => {
    expect(evaluateRank('E', { ...base, avg7: 81.5, streak: 14 }, J)).toBe('E');
    expect(evaluateRank('E', { ...base, avg7: 81.5, streak: 14, phaseCompleted: 1 }, J)).toBe('D');
  });
  it('C needs the push-up step', () => {
    const i = { ...base, avg7: 76.5, waist: 95, streak: 20, phaseCompleted: 1 };
    expect(evaluateRank('D', i, J)).toBe('D');
    expect(evaluateRank('D', { ...i, stepByTree: { ...i.stepByTree, push: 'pushup' } }, J)).toBe('C');
  });
  it('never demotes', () => {
    expect(evaluateRank('C', { ...base, avg7: 90 }, J)).toBe('C');
  });
  it('A accepts waist OR scan VFL ≤ 8', () => {
    const s = requirementStatus(rankDef('A'), { ...base, avg7: 64, waist: 90, vfl: 8, skillsAchieved: ['hollow_hold_30s'] }, J);
    expect(s.every((x) => x.met)).toBe(true);
  });
  it('recomp users skip weight requirements', () => {
    const s = requirementStatus(rankDef('D'), { ...base, streak: 14, phaseCompleted: 1 }, { ...J, goalType: 'recomp' });
    expect(s.some((x) => x.weightBased)).toBe(false);
    expect(s.every((x) => x.met)).toBe(true);
  });
  it('titles and journey %', () => {
    expect(hunterTitle('E')).toBe('Shadow Hunter · Rank E');
    expect(hunterTitle('N')).toBe('Shadow Hunter · Rank National Level');
    expect(journeyPct(72, J)).toBeCloseTo(0.5);
  });
});

describe('bosses', () => {
  const bosses = scaledMainBosses(86, 58);
  it('7-day average uses the last entry per day within the window', () => {
    const e = [{ date: '2026-12-01', weightKg: 86 }, { date: '2026-12-02', weightKg: 85.4 }, { date: '2026-12-02', weightKg: 85 }, { date: '2026-11-20', weightKg: 99 }];
    expect(sevenDayAvg(e, '2026-12-02')).toBe(85.5);
    expect(avgOver([], '2026-12-02')).toBeNull();
  });
  it('Muiz bosses keep their kg values; other users are rescaled', () => {
    expect(bosses[1]).toMatchObject({ fromKg: 85, toKg: 81, hp: 4 });
    const other = scaledMainBosses(100, 72);
    expect(other[0].fromKg).toBe(100);
    expect(other[5].toKg).toBe(72);
  });
  it('damage = drop of the 7-day average', () => {
    const v = mainBossView(bosses, 1, 83)!;
    expect(v.hpLeft).toBe(2);
    expect(v.pct).toBeCloseTo(0.5);
    expect(v.defeated).toBe(false);
  });
  it('one average can defeat several bosses', () => {
    expect(defeatedFrom(bosses, 0, 80.5).map((b) => b.id)).toEqual(['b_first_kilo', 'b_roti_golem']);
  });
  it('weight up = regenerated', () => {
    expect(regenerated(84.2, 84)).toBe(true);
    expect(regenerated(83.8, 84)).toBe(false);
  });
  it('side bosses rotate and skip bar-only bosses without a bar', () => {
    const def = ['s_streak_7', 's_waist_98', 's_streak_14', 's_pushup_10', 's_streak_30', 's_waist_92', 's_plank_60', 's_streak_60'];
    expect(currentSideBoss(def, ['chair'])?.id).toBe('s_waist_85');
    expect(currentSideBoss(def, ['pullup_bar'])?.id).toBe('s_pullup_1');
  });
  it('side boss damage per type', () => {
    const ctx = { streak: 5, waist: 100, startWaistCm: 102.7, prs: { forearm_plank: { seconds: 70 } }, equipment: [] };
    expect(sideBossDamage({ id: 'a', name: '', type: 'streak', hp: 7, xp: 1 }, ctx)).toBe(5);
    expect(sideBossDamage({ id: 'b', name: '', type: 'waist', hp: 4.7, xp: 1, fromCm: 102.7, toCm: 98 }, ctx)).toBe(2.7);
    expect(sideBossDamage({ id: 'c', name: '', type: 'strength', exercise: 'forearm_plank', unit: 'seconds', hp: 60, xp: 1 }, ctx)).toBe(60);
  });
});

describe('program', () => {
  it('weeks count from the program start; every 8th week is a deload', () => {
    expect(programWeek('2026-12-05', '2026-12-05')).toBe(1);
    expect(programWeek('2026-12-12', '2026-12-05')).toBe(2);
    expect(programWeek('2026-12-04', '2026-12-05')).toBe(0);
    expect(isDeloadWeek(8)).toBe(true);
    expect(isDeloadWeek(7)).toBe(false);
  });
  it('phase by week and job-change timing', () => {
    expect(calendarPhase(3).id).toBe(1);
    expect(calendarPhase(5).id).toBe(2);
    expect(calendarPhase(17).id).toBe(4);
    expect(jobChangeDue(5, 1)).toBe(true);
    expect(jobChangeDue(4, 1)).toBe(false);
  });
  it('pull tree uses the no-bar track by default', () => {
    expect(trackFor(['chair', 'table'])).toBe('no_bar');
    expect(treeSteps('pull', ['chair']).map((s) => s.id)).toEqual(['prone_ytw', 'table_row_bent', 'table_row_straight', 'table_row_feet_up']);
  });
  it('knee pain ≥ 4 regresses leg steps one step', () => {
    const g = { kneePain: 4, jointHotSwollen: false, phase: 1, nerveFlag: false, runningLocked: true };
    expect(prescribedStep('squat', 'bw_squat', ['chair'], g)?.id).toBe('box_squat');
  });
  it('equipment fallback: a table step without a table falls back', () => {
    const g = { kneePain: 0, jointHotSwollen: false, phase: 1, nerveFlag: false, runningLocked: true };
    expect(prescribedStep('push', 'incline_pushup_high', ['chair'], g)?.id).toBe('wall_pushup');
  });
  it('fills Full Body A with five missions and a walk finisher; STR focus adds sets', () => {
    const skills = defaultSkillProgress(['chair', 'table']);
    const g = { kneePain: 0, jointHotSwollen: false, phase: 1, nerveFlag: true, runningLocked: true };
    const r = fillTemplate(templateFor('p1_fullbody', 1)!, { skills, equipment: ['chair', 'table'], guard: g, strFocus: 3, agiFocus: 3, deload: false });
    expect(r.missions).toHaveLength(5);
    expect(r.missions.find((m) => m.treeId === 'push')!.sets).toBe(3);
    expect(r.missions.find((m) => m.treeId === 'squat')!.sets).toBe(2);
    expect(r.finisher).toMatchObject({ stepId: 'walk_zone2', target: 20 });
  });
  it('joint flag swaps the squat slot for seated mobility', () => {
    const skills = defaultSkillProgress(['chair']);
    const g = { kneePain: 0, jointHotSwollen: true, phase: 1, nerveFlag: false, runningLocked: true };
    const r = fillTemplate(templateFor('p1_fullbody', 1)!, { skills, equipment: ['chair'], guard: g, strFocus: 0, agiFocus: 0, deload: false });
    expect(r.missions[0].stepId).toBe('seated_mobility');
  });
  it('deload uses 2 sets', () => {
    const skills = defaultSkillProgress(['chair']);
    const g = { kneePain: 0, jointHotSwollen: false, phase: 2, nerveFlag: false, runningLocked: true };
    const r = fillTemplate(templateFor('deload_fullbody', 2)!, { skills, equipment: ['chair'], guard: g, strFocus: 9, agiFocus: 0, deload: true });
    expect(r.missions.every((m) => m.sets === 2)).toBe(true);
  });
  it('evolve prompt after the unlock target is hit in 2 sessions', () => {
    let sp = defaultSkillProgress(['chair']).find((s) => s.treeId === 'push')!;
    let r = registerSession(sp, { sets: 3, reps: 20 }, ['chair']);
    expect(r.evolveReady).toBe(false);
    r = registerSession(r.progress, { sets: 3, reps: 20 }, ['chair']);
    expect(r.evolveReady).toBe(true);
    sp = evolve(r.progress, ['chair']);
    expect(sp.currentStepId).toBe('incline_pushup_high');
    expect(sp.mastered).toEqual(['wall_pushup']);
  });
  it('base-stat test picks the starting step', () => {
    expect(startingStep('push', 25, ['chair', 'table'])).toBe('incline_pushup_low');
    expect(startingStep('push', 10, ['chair', 'table'])).toBe('incline_pushup_high');
    expect(startingStep('push', 5, ['chair', 'table'])).toBe('wall_pushup');
    expect(startingStep('core', 0, ['chair'])).toBe('dead_bug');
    expect(startingStep('core', 50, ['chair'])).toBe('tuck_hollow');
    expect(startingStep('pull', 20, ['pullup_bar'])).toBe('dead_hang');
  });
});

describe('gates', () => {
  const ctx: GateCtx = { rank: 'E', todayKey: '2026-12-05', trainingDays: [6, 1, 3], deload: false, weekKey: '2026-12-05', rewardedToday: [], hasInstanceKey: false };
  const g = (id: string) => findGate(id)!;
  it('gates above the user’s rank are sealed', () => {
    expect(gateStatus(g('g_e_artificial_beach'), ctx)).toBe('open');
    expect(gateStatus(g('g_d_villimale'), ctx)).toBe('sealed');
  });
  it('normal gates open on training days and stay open 48 h', () => {
    expect(gateWindow('2026-12-05', [6])?.openDay).toBe('2026-12-05');
    expect(gateWindow('2026-12-06', [6])?.openDay).toBe('2026-12-05');
    expect(gateWindow('2026-12-07', [6])).toBeNull();
    expect(gateStatus(g('g_e_artificial_beach'), { ...ctx, todayKey: '2026-12-07', trainingDays: [6] })).toBe('closed');
  });
  it('dungeon break when the window passes uncleared', () => {
    expect(isDungeonBreak('2026-12-05', [])).toBe(true);
    expect(isDungeonBreak('2026-12-05', ['2026-12-06'])).toBe(false);
  });
  it('one reward per gate per day', () => {
    expect(gateStatus(g('g_e_artificial_beach'), { ...ctx, rewardedToday: ['g_e_artificial_beach'] })).toBe('cleared');
  });
  it('red gates: B+, once per week, no leave or skip, emergency exit kept', () => {
    const red = g('g_b_fuvahmulah_red');
    expect(gateStatus(red, ctx)).toBe('sealed');
    expect(gateStatus(red, { ...ctx, rank: 'B' })).toBe('open');
    expect(gateStatus(red, { ...ctx, rank: 'B', redGateWeek: '2026-12-05' })).toBe('weekly_done');
    expect(canLeave(red)).toBe(false);
    expect(canSkipRest(red)).toBe(false);
  });
  it('instances are invisible without a key; safe zone only in deload weeks', () => {
    expect(gateStatus(g('i_e_sinamale'), ctx)).toBe('hidden');
    expect(gateStatus(g('i_e_sinamale'), { ...ctx, hasInstanceKey: true })).toBe('open');
    expect(gateStatus(g('g_safe_central_park'), ctx)).toBe('closed');
    expect(gateStatus(g('g_safe_central_park'), { ...ctx, deload: true })).toBe('open');
    expect(gateStatus(g('g_e_artificial_beach'), { ...ctx, deload: true })).toBe('closed');
  });
  it('double dungeon: C+, never with knee ≥ 3 or joint flag', () => {
    const always = () => 0;
    expect(rollDoubleDungeon(always, g('g_c_maafushi'), 'C', 0, false)).toBe(true);
    expect(rollDoubleDungeon(always, g('g_e_artificial_beach'), 'D', 0, false)).toBe(false);
    expect(rollDoubleDungeon(always, g('g_c_maafushi'), 'C', 3, false)).toBe(false);
    expect(rollDoubleDungeon(always, g('g_c_maafushi'), 'C', 0, true)).toBe(false);
    expect(rollDoubleDungeon(mulberry32(1), g('g_c_maafushi'), 'C', 0, false)).toBeTypeOf('boolean');
  });
  it('rewards use the gate multiplier', () => {
    expect(gateRewards(g('g_e_artificial_beach'), 1.1, 1.05)).toEqual({ xp: 110, gold: 63 });
  });
});

describe('attributes, skill web, shop', () => {
  it('attribute value = 10 + base + focus', () => {
    const c = { ...emptyCounters(), gates: 3, pushPullEvolutions: 1, km: 10, journals: 2 };
    expect(baseAttr('STR', c)).toBe(11);
    expect(baseAttr('AGI', c)).toBe(3);
    expect(attrValue('INT', c, { STR: 0, AGI: 0, VIT: 0, INT: 2, SEN: 0 })).toBe(16);
  });
  it('allocation spends one stat point', () => {
    const r = allocate(2, { STR: 0, AGI: 0, VIT: 0, INT: 0, SEN: 0 }, 'VIT')!;
    expect(r.statPoints).toBe(1);
    expect(r.focus.VIT).toBe(1);
    expect(allocate(0, r.focus, 'VIT')).toBeNull();
    expect(focusEffect('VIT', 6)).toMatch(/\+2 cups/);
  });
  it('skill web levels and locks', () => {
    const nodes = skillWebNodes({ risen: 2, streak: 15, km: 31, cardioStepIndex: 0, rank: 'E', runningUnlocked: false, runUnlocks: 0, counters: { ...emptyCounters(), cleanFasts: 13, gates: 7 }, displaySkills: 0 });
    const lv = Object.fromEntries(nodes.map((n) => [n.id, n.level]));
    expect(lv).toMatchObject({ shadow_extraction: 2, persistence: 2, dash: 2, stealth: 2, iron_body: 1, quicksilver: 0 });
    expect(nodes.find((n) => n.id === 'rulers_authority')!.locked).toBe(true);
  });
  const ctx = { gold: 5000, shields: 1, inventory: [], rank: 'E' as const, stealthLevel: 0 };
  const item = (id: string) => allShopItems([]).find((i) => i.id === id)!;
  it('the shop never sells XP or stats', () => {
    expect(allShopItems([]).some((i) => /xp|stat|rank|attribute/i.test(i.id) && i.id !== 'xp_potion')).toBe(false);
    expect(SHOP.items.some((i) => i.id === 'xp_potion')).toBe(false);
  });
  it('shield cap counts held + unused', () => {
    expect(canBuy(item('shield'), ctx).ok).toBe(true);
    expect(canBuy(item('shield'), { ...ctx, shields: 2 }).ok).toBe(false);
    expect(canBuy(item('shield'), { ...ctx, inventory: [{ itemId: 'shield', name: 'Shield', boughtAt: 'x' }] }).ok).toBe(false);
  });
  it('gold and requirements', () => {
    expect(canBuy(item('rest_pass'), { ...ctx, gold: 799 }).ok).toBe(false);
    expect(canBuy(item('emblem_gold'), ctx).ok).toBe(false);
    expect(canBuy(item('emblem_gold'), { ...ctx, rank: 'C' }).ok).toBe(true);
    expect(canBuy(item('title_night_stalker'), { ...ctx, stealthLevel: 2 }).ok).toBe(true);
  });
  it('rest pass: max 1 per week, not on a cleared day', () => {
    expect(canUse('rest_pass', { shields: 0, weekKey: 'w', dayCleared: false }).ok).toBe(true);
    expect(canUse('rest_pass', { shields: 0, weekKey: 'w', lastRestPassWeek: 'w', dayCleared: false }).ok).toBe(false);
    expect(canUse('rest_pass', { shields: 0, weekKey: 'w', dayCleared: true }).ok).toBe(false);
    expect(canUse('shield', { shields: 2, weekKey: 'w', dayCleared: false }).ok).toBe(false);
  });
});
