import { Goal, SystemWindow } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { MAX_MEALS_PER_DAY, MEAL_XP, onPlanState } from '@/engine/meals';
import { localHHMM } from '@/engine/time';
import { useHunter } from '@/store/useHunter';
import { FoodChips } from './FoodChips';

const ON_PLAN_LABEL = {
  claimed: 'On plan today ✓',
  nothing_eaten: 'Eat a planned meal first',
  meals_left: 'Eat or remove the meals left on the plan',
  ready: `I ate only what I planned (+${MEAL_XP.onPlan} XP)`,
} as const;

/** Today's plan: planned meals with Eat / Remove, the dish picker, and the honest "nothing else eaten" claim. */
export function MealPlan({ onBuild }: { onBuild: () => void }) {
  const s = useHunter();
  const meals = s.today.meals ?? [];
  const dishes = s.kv.dishes ?? [];
  const st = onPlanState(meals, !!s.today.onPlan);
  const full = meals.length >= MAX_MEALS_PER_DAY;
  return (
    <SystemWindow header="MEAL PLAN" subtitle="Plan today's meals before you eat." footer={<><b>RULE:</b> no snacking between meals. A planned treat counts as on plan.</>}>
      <div className="rew" style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
        <span className="chip c-cyan">Plan +{MEAL_XP.plan} XP</span>
        <span className="chip c-teal">Eat it +{MEAL_XP.eat} XP</span>
        <span className="chip g">On plan +{MEAL_XP.onPlan} XP</span>
      </div>
      <Goal>TODAY</Goal>
      {meals.length === 0 && <p className="sub center">No meals planned yet. Pick a dish below.</p>}
      {meals.map((m) => (
        <div key={m.id} className={`meal ${m.eatenAt ? 'done' : ''}`}>
          <span className="cbx" aria-hidden="true">{m.eatenAt ? '✓' : ''}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="c-n">{m.name}{m.treat ? <span className="chip c-vio" style={{ marginLeft: 6 }}>TREAT</span> : null}</div>
            {m.eatenAt && <div className="it-d">Eaten {localHHMM(m.eatenAt)}</div>}
            <FoodChips ids={m.foods} />
          </div>
          {m.eatenAt ? (
            <Button small variant="ghost" aria-label={`Undo eaten: ${m.name}`} onClick={() => void s.undoEat(m.id)}>Undo</Button>
          ) : (
            <div className="row" style={{ flexDirection: 'column', gap: 6 }}>
              <Button small variant="primary" aria-label={`Mark eaten: ${m.name}`} onClick={() => void s.eatMeal(m.id)}>Eaten</Button>
              <Button small variant="ghost" aria-label={`Remove from plan: ${m.name}`} onClick={() => void s.unplanMeal(m.id)}>Remove</Button>
            </div>
          )}
        </div>
      ))}
      <div className="hud-div" />
      <p className="lbl" style={{ margin: '0 0 8px' }}>Add to today{full ? ' · plan full' : ''}</p>
      {dishes.length === 0 ? (
        <Button variant="primary" full onClick={onBuild}>Build your first dish</Button>
      ) : (
        <div className="fpick">
          {dishes.map((d) => (
            <button key={d.id} type="button" className={`fopt ${d.treat ? 'fg-t' : 'fg-x'}`} disabled={full} aria-label={`Plan ${d.name}`} onClick={() => void s.planMeal(d.id)}>
              + {d.name}
            </button>
          ))}
        </div>
      )}
      <Button variant="gold" full style={{ marginTop: 14 }} disabled={st !== 'ready'} onClick={() => void s.claimOnPlan()}>{ON_PLAN_LABEL[st]}</Button>
      <p className="it-d center" style={{ marginTop: 6 }}>Honest check: tap only if nothing else was eaten today outside the plan.</p>
    </SystemWindow>
  );
}
