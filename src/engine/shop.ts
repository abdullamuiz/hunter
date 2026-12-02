import { RANKS, SHOP, type Rank, type ShopItemDef } from '@/data';
import { MAX_SHIELDS } from './dailyQuest';
import type { CustomReward, InventoryItem } from './types';

export const FORBIDDEN_IDS = ['xp', 'stat_points', 'rank', 'attribute']; // never sold

export interface ShopCtx { gold: number; shields: number; inventory: InventoryItem[]; rank: Rank; stealthLevel: number }

const unused = (inv: InventoryItem[], id: string) => inv.filter((i) => i.itemId === id && !i.usedAt).length;

export function allShopItems(custom: CustomReward[]): (ShopItemDef & { real?: boolean })[] {
  return [
    ...SHOP.items,
    ...SHOP.realRewardSeeds.map((r) => ({ ...r, real: true })),
    ...custom.map((c) => ({ id: c.id, name: c.name, price: c.price, rarity: 'l' as const, desc: 'Your reward', real: true })),
  ];
}

export function requirementMet(item: ShopItemDef, c: ShopCtx): boolean {
  if (!item.requires) return true;
  const rank = item.requires.match(/^Rank (\w)$/);
  if (rank) return RANKS.indexOf(c.rank) >= RANKS.indexOf(rank[1] as Rank);
  const stealth = item.requires.match(/^Stealth LVL (\d)$/);
  if (stealth) return c.stealthLevel >= +stealth[1];
  return true;
}

export type BuyCheck = { ok: true } | { ok: false; reason: string };

export function canBuy(item: ShopItemDef, c: ShopCtx): BuyCheck {
  if (FORBIDDEN_IDS.includes(item.id)) return { ok: false, reason: 'Strength is earned, not bought.' };
  if (c.gold < item.price) return { ok: false, reason: 'Not enough gold' };
  if (!requirementMet(item, c)) return { ok: false, reason: `Requires ${item.requires}` };
  if (item.id === 'shield' && c.shields + unused(c.inventory, 'shield') >= MAX_SHIELDS) return { ok: false, reason: 'Shields full (max 2)' };
  const cosmetic = !item.usable && !('real' in item && item.real) && item.rarity !== 'u';
  if (cosmetic && c.inventory.some((i) => i.itemId === item.id)) return { ok: false, reason: 'Owned' };
  return { ok: true };
}

export type UseCheck = { ok: true } | { ok: false; reason: string };

export interface UseCtx { shields: number; weekKey: string; lastRestPassWeek?: string; dayCleared: boolean }

/** Rest Day Pass: max 1 per week and only on an uncleared day. Shield: max 2 held. */
export function canUse(itemId: string, c: UseCtx): UseCheck {
  if (itemId === 'rest_pass') {
    if (c.lastRestPassWeek === c.weekKey) return { ok: false, reason: 'One Rest Day Pass per week' };
    if (c.dayCleared) return { ok: false, reason: 'Today is already cleared' };
    return { ok: true };
  }
  if (itemId === 'shield') return c.shields >= MAX_SHIELDS ? { ok: false, reason: 'Shields full' } : { ok: true };
  if (itemId === 'xp_potion' || itemId === 'instant_key') return { ok: true };
  return { ok: false, reason: 'Not usable' };
}

export const RARITY_LABEL = { c: 'COMMON', u: 'UTILITY', r: 'RARE', l: 'LEGENDARY' } as const;
