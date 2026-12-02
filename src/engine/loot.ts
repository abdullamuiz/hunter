import { SYSTEM, type LootEntry } from '@/data';

export type Rng = () => number;

/** Seedable PRNG (mulberry32) so loot is testable. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const defaultRng: Rng = () => Math.random();

export type LootDrop =
  | { type: 'gold'; amount: number }
  | { type: 'item'; id: string }
  | { type: 'shield'; amount: number };

export const INSTANCE_KEY_CHANCE = 0.04;

export function pickWeighted(rng: Rng, table: LootEntry[] = SYSTEM.lootTable): LootEntry {
  const total = table.reduce((a, e) => a + e.w, 0);
  let x = rng() * total;
  for (const e of table) {
    x -= e.w;
    if (x < 0) return e;
  }
  return table[table.length - 1];
}

/** Roll one loot box. ~4% of boxes also contain an Instance Dungeon Key. */
export function rollLoot(rng: Rng = defaultRng, table: LootEntry[] = SYSTEM.lootTable): LootDrop[] {
  const e = pickWeighted(rng, table);
  const drops: LootDrop[] = [];
  if (e.type === 'gold') drops.push({ type: 'gold', amount: e.min + Math.floor(rng() * (e.max - e.min + 1)) });
  else if (e.type === 'item') drops.push({ type: 'item', id: e.id });
  else drops.push({ type: 'shield', amount: e.amount });
  if (rng() < INSTANCE_KEY_CHANCE) drops.push({ type: 'item', id: 'instant_key' });
  return drops;
}

/** Hidden Quest: rare loot, guaranteed key. */
export function rollHiddenQuestLoot(): LootDrop[] {
  return [{ type: 'gold', amount: 500 }, { type: 'item', id: 'instant_key' }];
}

export function describeDrop(d: LootDrop): string {
  if (d.type === 'gold') return `+${d.amount} gold`;
  if (d.type === 'shield') return `+${d.amount} streak shield`;
  return { rest_pass: 'Rest Day Pass', xp_potion: 'XP Potion', instant_key: 'Instance Dungeon Key' }[d.id] ?? d.id;
}
