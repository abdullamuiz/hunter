import { checkDish, countTreats, MAX_REWARD_TOKENS, MEAL_XP, mealTagsFor, onPlanState, planBlock, REWARD_DAYS, settleRewardWeek, treatSlot } from '@/engine/meals';
import { weekKeyOfDay } from '@/engine/time';
import type { Dish, PlannedMeal } from '@/engine/types';
import { now } from '@/lib/clock';
import { repo } from '@/db/repo';
import { mults } from '../selectors';
import { award, begin, reverse, type Work } from '../work';
import type { GetFn, SetFn } from '../useHunter';

export interface DishInput { id?: string; name: string; foods: string[]; treat?: boolean }

export interface MealActions {
  saveDish: (d: DishInput) => Promise<boolean>;
  deleteDish: (id: string) => Promise<void>;
  planMeal: (dishId: string) => Promise<void>;
  unplanMeal: (mealId: string) => Promise<void>;
  eatMeal: (mealId: string) => Promise<void>;
  undoEat: (mealId: string) => Promise<void>;
  claimOnPlan: () => Promise<void>;
  /** Honest log: "I ate off plan today". Never costs XP by itself; 4 days in a row open the Penalty Zone (a walk). */
  setOffPlan: (on: boolean) => Promise<void>;
  /** Weekly check: last week's on-plan days → Reward Meal token. Safe to call often. */
  settleMealRewards: () => Promise<void>;
  addStarterDish: (name: string, foods: string[]) => Promise<boolean>;
}

const newId = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function mealActions(get: GetFn, set: SetFn): MealActions {
  /** Start a work object with today's meals copied, so edits never mutate state in place. */
  function start(): Work & { meals: PlannedMeal[] } {
    const s = get();
    const w = begin(s);
    const meals = (s.today.meals ?? []).map((m) => ({ ...m }));
    w.today.meals = meals;
    return Object.assign(w, { meals });
  }

  return {
    saveDish: async (d) => {
      const s = get();
      const foods = [...new Set(d.foods)];
      if (!checkDish(d.name, foods, d.treat).ok) return false;
      const dishes = s.kv.dishes ?? [];
      const prev = d.id ? dishes.find((x) => x.id === d.id) : undefined;
      const dish: Dish = { id: prev?.id ?? newId('d'), name: d.name.trim(), foods, treat: !!d.treat, createdAt: prev?.createdAt ?? new Date(now()).toISOString(), eatenCount: prev?.eatenCount ?? 0 };
      const w = begin(s);
      w.kv = { ...s.kv, dishes: prev ? dishes.map((x) => (x.id === dish.id ? dish : x)) : [...dishes, dish] };
      w.toasts.push({ text: prev ? `Dish updated: ${dish.name}` : `Dish saved: ${dish.name}`, tone: 'teal' });
      await s.commit(w);
      return true;
    },

    deleteDish: async (id) => {
      const s = get();
      const w = begin(s);
      w.kv = { ...s.kv, dishes: (s.kv.dishes ?? []).filter((x) => x.id !== id) };
      await s.commit(w);
    },

    planMeal: async (dishId) => {
      await get().settleMealRewards();
      const s = get();
      const dish = (s.kv.dishes ?? []).find((x) => x.id === dishId);
      if (!dish) return;
      const week = weekKeyOfDay(s.today.date);
      const weekDays = [...s.recentDays.filter((d) => d.date !== s.today.date && weekKeyOfDay(d.date) === week), s.today];
      const used = countTreats(weekDays);
      const tokens = s.kv.rewardMeals?.tokens ?? 0;
      const block = planBlock(s.today.meals ?? [], !!dish.treat, used, tokens);
      if (block === 'full') return s.toast('Three meals is the plan. No snacking between meals.', 'cyan');
      if (block === 'treat_used') return s.toast('Both flexible meals are planned this week. A strong week earns a Reward Meal.', 'cyan');
      const reward = !!dish.treat && treatSlot(used) === 'reward';
      const w = start();
      const m: PlannedMeal = { id: newId('m'), dishId: dish.id, name: dish.name, foods: dish.foods, treat: dish.treat, reward: reward || undefined, plannedAt: now() };
      w.meals.push(m);
      if (reward) w.kv = { ...s.kv, rewardMeals: { ...s.kv.rewardMeals, tokens: tokens - 1 } };
      award(w, MEAL_XP.plan, `Meal planned · ${dish.name}`, `meal:plan:${m.id}`, mults(s.snapshot()).xp);
      await s.commit(w);
    },

    unplanMeal: async (mealId) => {
      const s = get();
      const m = (s.today.meals ?? []).find((x) => x.id === mealId);
      if (!m || m.eatenAt) return;
      const w = start();
      w.today.meals = w.meals.filter((x) => x.id !== mealId);
      reverse(w, `meal:plan:${mealId}`);
      if (m.reward) w.kv = { ...s.kv, rewardMeals: { ...s.kv.rewardMeals, tokens: Math.min(MAX_REWARD_TOKENS, (s.kv.rewardMeals?.tokens ?? 0) + 1) } };
      await s.commit(w);
    },

    eatMeal: async (mealId) => {
      const s = get();
      const w = start();
      const m = w.meals.find((x) => x.id === mealId);
      if (!m || m.eatenAt) return;
      m.eatenAt = now();
      w.today.mealTags = [...new Set([...s.today.mealTags, ...mealTagsFor(m.foods)])];
      // A planned treat is on plan but earns no eating XP.
      if (m.reward) award(w, MEAL_XP.reward, `Reward meal enjoyed · ${m.name}`, `meal:eat:${m.id}`, mults(s.snapshot()).xp);
      else if (!m.treat) award(w, MEAL_XP.eat, `Planned meal eaten · ${m.name}`, `meal:eat:${m.id}`, mults(s.snapshot()).xp);
      else w.toasts.push({ text: `Flexible meal logged · ${m.name}. Enjoy it, then back to the plan.`, tone: 'violet' });
      w.kv = { ...s.kv, dishes: (s.kv.dishes ?? []).map((d) => (d.id === m.dishId ? { ...d, eatenCount: d.eatenCount + 1 } : d)) };
      await s.commit(w);
    },

    undoEat: async (mealId) => {
      const s = get();
      const w = start();
      const m = w.meals.find((x) => x.id === mealId);
      if (!m?.eatenAt) return;
      delete m.eatenAt;
      reverse(w, `meal:eat:${m.id}`);
      if (s.today.onPlan) {
        w.today.onPlan = false;
        reverse(w, 'meal:onplan');
        if (w.today.xpAwarded['meal:nday'] !== undefined) {
          delete w.today.xpAwarded['meal:nday'];
          delete w.today.xpAwarded['nutrition:day'];
          w.game.counters.nutritionDays = Math.max(0, w.game.counters.nutritionDays - 1);
        }
      }
      w.kv = { ...s.kv, dishes: (s.kv.dishes ?? []).map((d) => (d.id === m.dishId ? { ...d, eatenCount: Math.max(0, d.eatenCount - 1) } : d)) };
      await s.commit(w);
    },

    claimOnPlan: async () => {
      const s = get();
      if (onPlanState(s.today.meals ?? [], !!s.today.onPlan) !== 'ready') return;
      const w = start();
      w.today.onPlan = true;
      award(w, MEAL_XP.onPlan, 'On plan: nothing else eaten', 'meal:onplan', mults(s.snapshot()).xp);
      if (w.today.xpAwarded['nutrition:day'] === undefined) {
        w.today.xpAwarded['nutrition:day'] = 0;
        w.today.xpAwarded['meal:nday'] = 0;
        w.game.counters.nutritionDays += 1;
      }
      await s.commit(w);
    },

    setOffPlan: async (on) => {
      const s = get();
      if (!!s.today.offPlan === on) return;
      const w = start();
      w.today.offPlan = on || undefined;
      // Off plan and "only what I planned" can't both be true: the on-plan claim is undone (its XP only).
      if (on && s.today.onPlan) {
        w.today.onPlan = false;
        reverse(w, 'meal:onplan');
      }
      await s.commit(w);
    },

    settleMealRewards: async () => {
      const s = get();
      const r = settleRewardWeek(s.today.date, s.recentDays, s.kv.rewardMeals?.checkedWeek, s.kv.rewardMeals?.tokens ?? 0);
      if (!r) return;
      // Touch only the KV record (no full-state commit), so a concurrent action is never overwritten.
      const kv = { ...get().kv, rewardMeals: { tokens: r.tokens, checkedWeek: r.week } };
      set({ kv });
      await repo.putKV('state', kv); // same key the store uses for KvState
      if (r.earned) {
        const o = { kind: 'message' as const, title: 'REWARD MEAL UNLOCKED', body: `${r.onPlanDays} on-plan days last week (${REWARD_DAYS} needed). Plan a treat dish as your Reward Meal: +${MEAL_XP.reward} XP when you enjoy it slowly, as planned.` };
        set({ overlays: [...get().overlays, o] });
      }
    },

    addStarterDish: async (name, foods) => {
      if ((get().kv.dishes ?? []).some((d) => d.name === name)) return false;
      return get().saveDish({ name, foods });
    },
  };
}
