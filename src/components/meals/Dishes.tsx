import { useEffect, useState } from 'react';
import { SystemWindow, SysLines } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { FOODS } from '@/data';
import type { Dish } from '@/engine/types';
import { useHunter } from '@/store/useHunter';
import { DishBuilder } from './DishBuilder';
import { FoodChips } from './FoodChips';
import { MealPlan } from './MealPlan';

const NO_DISHES: Dish[] = [];

/** Meal section: today's plan, the dish book, and the fullness rules. */
export function MealSection() {
  const dishes = useHunter((s) => s.kv.dishes) ?? NO_DISHES;
  const [editing, setEditing] = useState<Dish | 'new' | null>(null);
  const settle = useHunter((s) => s.settleMealRewards);
  const addStarter = useHunter((s) => s.addStarterDish);
  useEffect(() => { void settle(); }, [settle]);
  const starters = FOODS.starters.filter((x) => !dishes.some((d) => d.name === x.name));
  return (
    <>
      <MealPlan onBuild={() => setEditing('new')} />
      <SystemWindow tab="MY DISHES">
        {dishes.length === 0 && <p className="sub">Build dishes from foods you can eat. Each one: a protein, volume foods and one fat serving.</p>}
        {[...dishes].sort((a, b) => b.eatenCount - a.eatenCount).map((d) => (
          <div key={d.id} className="meal">
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="c-n">{d.name}{d.treat ? <span className="chip c-vio" style={{ marginLeft: 6 }}>FLEX</span> : null}</div>
              <div className="it-d">Eaten {d.eatenCount}×</div>
              <FoodChips ids={d.foods} />
            </div>
            <Button small aria-label={`Edit ${d.name}`} onClick={() => setEditing(d)}>Edit</Button>
          </div>
        ))}
        <Button variant="primary" full style={{ marginTop: 10 }} onClick={() => setEditing('new')}>+ Build a dish</Button>
        {starters.length > 0 && (
          <>
            <p className="lbl" style={{ margin: '14px 0 8px' }}>Quick add · go-to plates</p>
            <div className="fpick">
              {starters.map((x) => (
                <button key={x.name} type="button" className="fopt fg-x" aria-label={`Add starter dish ${x.name}`} onClick={() => void addStarter(x.name, x.foods)}>+ {x.name}</button>
              ))}
            </div>
          </>
        )}
      </SystemWindow>
      <SystemWindow tab="MEAL RULES" tabTone="t">
        <SysLines lines={FOODS.tips} />
      </SystemWindow>
      {editing && <DishBuilder key={editing === 'new' ? 'new' : editing.id} open dish={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
