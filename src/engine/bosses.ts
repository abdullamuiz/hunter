import { BOSSES, type MainBoss, type SideBoss } from '@/data';
import { addDays } from './time';
import type { BodyEntry, Equipment } from './types';

/** Gold per main boss (GAME_RULES §13: boss 100–800). Side bosses pay half their XP in gold. */
export const MAIN_BOSS_GOLD = [100, 200, 300, 400, 500, 800];
export const sideBossGold = (b: SideBoss) => Math.round(b.xp / 2);

const MUIZ_START = BOSSES.main[0].fromKg;
const MUIZ_GOAL = BOSSES.main[BOSSES.main.length - 1].toKg;
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Average of weights logged in the 7 game days ending at `dayKey` (latest entry per day). */
export function avgOver(entries: BodyEntry[], dayKey: string, days = 7): number | null {
  const from = addDays(dayKey, -(days - 1));
  const byDay = new Map<string, number>();
  for (const e of entries) if (e.weightKg !== undefined && e.date >= from && e.date <= dayKey) byDay.set(e.date, e.weightKg);
  if (!byDay.size) return null;
  const v = [...byDay.values()];
  return r1(v.reduce((a, b) => a + b, 0) / v.length);
}

export const sevenDayAvg = (entries: BodyEntry[], dayKey: string) => avgOver(entries, dayKey, 7);
export const prevWeekAvg = (entries: BodyEntry[], dayKey: string) => avgOver(entries, addDays(dayKey, -7), 7);

export function latestWaist(entries: BodyEntry[]): { cm: number; date: string } | null {
  const w = entries.filter((e) => e.waistCm !== undefined).sort((a, b) => a.date.localeCompare(b.date)).pop();
  return w ? { cm: w.waistCm!, date: w.date } : null;
}

export interface ScaledBoss extends MainBoss { index: number; gold: number }

/** Main bosses are a reference kg chain, rescaled to each user's own journey. */
export function scaledMainBosses(startKg: number, goalKg: number): ScaledBoss[] {
  const k = (startKg - goalKg) / (MUIZ_START - MUIZ_GOAL);
  const map = (kg: number) => r1(startKg - (MUIZ_START - kg) * k);
  return BOSSES.main.map((b, index) => {
    const fromKg = map(b.fromKg), toKg = map(b.toKg);
    return { ...b, fromKg, toKg, hp: r1(fromKg - toKg), index, gold: MAIN_BOSS_GOLD[index] ?? 500 };
  });
}

export interface BossView { boss: ScaledBoss; hpLeft: number; pct: number; defeated: boolean }

export function mainBossView(bosses: ScaledBoss[], index: number, avg7: number | null): BossView | null {
  const boss = bosses[index];
  if (!boss) return null;
  const avg = avg7 ?? boss.fromKg;
  const hpLeft = r1(Math.max(0, Math.min(boss.hp, avg - boss.toKg)));
  return { boss, hpLeft, pct: boss.hp ? hpLeft / boss.hp : 0, defeated: avg <= boss.toKg };
}

/** All bosses whose target the 7-day average has passed, starting at `index`. */
export function defeatedFrom(bosses: ScaledBoss[], index: number, avg7: number | null): ScaledBoss[] {
  if (avg7 === null) return [];
  const out: ScaledBoss[] = [];
  for (let i = index; i < bosses.length && avg7 <= bosses[i].toKg; i++) out.push(bosses[i]);
  return out;
}

/** Weight up vs the previous average = "boss regenerated" (no shame copy). */
export const regenerated = (avg7: number | null, prevAvg: number | null) => avg7 !== null && prevAvg !== null && avg7 > prevAvg;

export interface SideCtx { streak: number; waist: number | null; startWaistCm: number; prs: Record<string, { reps?: number; seconds?: number }>; equipment: Equipment[] }

export function currentSideBoss(defeated: string[], equipment: Equipment[]): SideBoss | undefined {
  return BOSSES.side.find((b) => !defeated.includes(b.id) && (!b.requires || b.requires.some((r) => equipment.includes(r as Equipment))));
}

/** Damage dealt so far (0..hp). Waist bosses shift to the user's own start waist. */
export function sideBossDamage(b: SideBoss, c: SideCtx): number {
  if (b.type === 'streak') return Math.min(b.hp, c.streak);
  if (b.type === 'waist') {
    if (c.waist === null) return 0;
    const shift = c.startWaistCm - BOSSES.side.find((x) => x.type === 'waist')!.fromCm!;
    const from = b.fromCm! + shift;
    return r1(Math.max(0, Math.min(b.hp, from - c.waist)));
  }
  const pr = c.prs[b.exercise!];
  const v = b.unit === 'seconds' ? pr?.seconds ?? 0 : pr?.reps ?? 0;
  return Math.min(b.hp, v);
}

export const sideBossDefeated = (b: SideBoss, c: SideCtx) => sideBossDamage(b, c) >= b.hp;
