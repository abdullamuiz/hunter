// A "work" object collects the changes of one action: engine results are applied here, then committed in one go.
import { describeDrop, type LootDrop } from '@/engine/loot';
import { addShield } from '@/engine/streak';
import { sealGold } from '@/engine/marks';
import { applyXp, removeXp } from '@/engine/xp';
import type { DayLog, GameState, Habit, InventoryItem, SkillProgress } from '@/engine/types';
import { SHOP } from '@/data';
import type { DataState, KvState, Overlay, Toast } from './types';

export interface Work {
  game: GameState;
  today: DayLog;
  habits?: Habit[];
  skills?: SkillProgress[];
  kv?: KvState;
  newItems: InventoryItem[];
  overlays: Overlay[];
  toasts: Omit<Toast, 'id'>[];
}

export function begin(s: DataState): Work {
  return {
    game: { ...s.game, counters: { ...s.game.counters }, focus: { ...s.game.focus }, weeklyXp: { ...s.game.weeklyXp } },
    today: { ...s.today, dailyQuest: { ...s.today.dailyQuest }, ticks: { ...s.today.ticks }, xpAwarded: { ...s.today.xpAwarded }, penalty: { ...s.today.penalty } },
    newItems: [], overlays: [], toasts: [],
  };
}

/** Award XP once per idempotency key (source key), with a buff multiplier. */
export function award(w: Work, xp: number, source: string, key: string | null, mult = 1): number {
  if (xp <= 0) return 0;
  if (key && w.today.xpAwarded[key] !== undefined) return 0;
  const r = applyXp(w.game, xp, mult);
  w.game = { ...w.game, ...r.state, weeklyXp: { ...w.game.weeklyXp, xp: w.game.weeklyXp.xp + r.gained } };
  if (key) w.today.xpAwarded[key] = r.gained;
  w.toasts.push({ text: `+${r.gained} XP · ${source}`, tone: 'gold' });
  if (r.levelsGained) w.overlays.push({ kind: 'levelUp', level: r.state.level });
  return r.gained;
}

export function reverse(w: Work, key: string): void {
  const xp = w.today.xpAwarded[key];
  if (xp === undefined) return;
  w.game = { ...w.game, ...removeXp(w.game, xp), weeklyXp: { ...w.game.weeklyXp, xp: Math.max(0, w.game.weeklyXp.xp - xp) } };
  delete w.today.xpAwarded[key];
}

/** Credit gold, or seal it in the vault while a Penalty Mark is pending (released when all marks clear). */
export function creditGold(w: Work, g: number): void {
  if (g > 0 && (w.game.marks?.count ?? 0) > 0) w.game = { ...w.game, marks: sealGold(w.game.marks!, g, w.today.date) };
  else w.game.gold += g;
}

export function addGold(w: Work, amount: number, mult = 1): number {
  const g = Math.round(amount * mult);
  creditGold(w, g);
  return g;
}

export function addInventory(w: Work, itemId: string, nowIso: string): void {
  const name = [...SHOP.items, ...SHOP.lootOnly].find((i) => i.id === itemId)?.name ?? itemId;
  w.newItems.push({ itemId, name, boughtAt: nowIso });
}

/** Apply loot drops; returns readable lines. */
export function applyLoot(w: Work, drops: LootDrop[], nowIso: string): string[] {
  for (const d of drops) {
    if (d.type === 'gold') creditGold(w, d.amount);
    else if (d.type === 'shield') {
      const before = w.game.shields;
      w.game.shields = addShield(w.game.shields);
      if (w.game.shields === before) creditGold(w, 30);
    } else addInventory(w, d.id, nowIso);
  }
  return drops.map(describeDrop);
}
