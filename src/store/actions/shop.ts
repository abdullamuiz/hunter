import { MAX_MARKS } from '@/engine/marks';
import { repo } from '@/db/repo';
import { canBuy, canUse, allShopItems } from '@/engine/shop';
import { stealthLevel } from '@/engine/skillWeb';
import { countDay } from '@/engine/streak';
import type { CustomReward } from '@/engine/types';
import { now } from '@/lib/clock';
import { mults, weekKeyNow } from '../selectors';
import { award, begin } from '../work';
import type { GetFn, SetFn } from '../useHunter';

export interface ShopActions {
  buy: (itemId: string) => Promise<{ ok: boolean; reason?: string }>;
  useItem: (inventoryId: number) => Promise<{ ok: boolean; reason?: string }>;
  claimReal: (inventoryId: number) => Promise<void>;
  addReward: (name: string, price: number) => Promise<void>;
  removeReward: (id: string) => Promise<void>;
  setActiveTitle: (title: string | undefined) => Promise<void>;
}

export function shopActions(get: GetFn, set: SetFn): ShopActions {
  const iso = () => new Date(now()).toISOString();
  return {
    buy: async (itemId) => {
      const s = get();
      const item = allShopItems(s.rewards).find((i) => i.id === itemId);
      if (!item) return { ok: false, reason: 'Unknown item' };
      if ((s.game.marks?.count ?? 0) >= MAX_MARKS) return { ok: false, reason: 'Shop closed: three Penalty Marks. Clear one to reopen it.' };
      const check = canBuy(item, { gold: s.game.gold, shields: s.game.shields, inventory: s.inventory, rank: s.game.rank, stealthLevel: stealthLevel(s.game.counters.cleanFasts) });
      if (!check.ok) return check;
      const w = begin(s);
      w.game.gold -= item.price;
      w.newItems.push({ itemId: item.id, name: item.name, boughtAt: iso(), real: !!item.real });
      if (item.id.startsWith('title_')) w.game.titles = [...w.game.titles, item.name.replace(/^Title: /, '')];
      w.toasts.push({ text: `Purchased: ${item.name}`, tone: 'gold' });
      await s.commit(w);
      return { ok: true };
    },

    useItem: async (inventoryId) => {
      const s = get();
      const inv = s.inventory.find((i) => i.id === inventoryId);
      if (!inv || inv.usedAt) return { ok: false, reason: 'Not available' };
      const wk = weekKeyNow(s.snapshot());
      const dq = s.today.dailyQuest;
      const check = canUse(inv.itemId, { shields: s.game.shields, weekKey: wk, lastRestPassWeek: s.game.lastRestPassWeek, dayCleared: dq.claimed || dq.excused });
      if (!check.ok) return check;
      if (inv.itemId === 'instant_key') return { ok: true }; // consumed when the instance gate is cleared
      const w = begin(s);
      if (inv.itemId === 'rest_pass') {
        w.today.dailyQuest.excused = true;
        w.game.lastRestPassWeek = wk;
        Object.assign(w.game, countDay(w.game));
        w.toasts.push({ text: 'Rest Day Pass used — streak safe, no rewards today.', tone: 'teal' });
      } else if (inv.itemId === 'shield') {
        w.game.shields += 1;
      } else if (inv.itemId === 'xp_potion') {
        award(w, 100, 'XP Potion', null, mults(s.snapshot()).xp);
      }
      const used = { ...inv, usedAt: iso() };
      await repo.putInventoryItem(used);
      set({ inventory: s.inventory.map((i) => (i.id === inventoryId ? used : i)) });
      await get().commit(w);
      return { ok: true };
    },

    claimReal: async (inventoryId) => {
      const s = get();
      const inv = s.inventory.find((i) => i.id === inventoryId);
      if (!inv) return;
      const next = { ...inv, realLifeClaimedAt: iso() };
      await repo.putInventoryItem(next);
      set({ inventory: s.inventory.map((i) => (i.id === inventoryId ? next : i)) });
    },

    addReward: async (name, price) => {
      if (!name.trim() || !(price > 0)) return;
      const r: CustomReward = { id: `c${now()}`, name: name.trim(), price: Math.round(price) };
      await repo.putReward(r);
      set({ rewards: [...get().rewards, r] });
    },

    removeReward: async (id) => {
      await repo.deleteReward(id);
      set({ rewards: get().rewards.filter((r) => r.id !== id) });
    },

    setActiveTitle: async (title) => {
      const s = get();
      const w = begin(s);
      w.game.activeTitle = title;
      await s.commit(w);
    },
  };
}
