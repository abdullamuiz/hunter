import { Goal, SystemWindow } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { MENU_DEVIATION_DAYS } from '@/engine/commitment';
import { menuRuleFor } from '@/store/selectors';
import { countTreats, MAX_MEALS_PER_DAY, MEAL_XP, onPlanState, REWARD_DAYS, TREATS_PER_WEEK } from '@/engine/meals';
import { weekKeyOfDay } from '@/engine/time';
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
  const menuRule = menuRuleFor(s.profile);
  const st = onPlanState(meals, !!s.today.onPlan);
  const full = meals.length >= MAX_MEALS_PER_DAY;
  const week = weekKeyOfDay(s.today.date);
  const weekDays = [...s.recentDays.filter((d) => d.date !== s.today.date && weekKeyOfDay(d.date) === week), s.today];
  const flexUsed = countTreats(weekDays);
  const onPlanDays = weekDays.filter((d) => d.onPlan).length;
  const tokens = s.kv.rewardMeals?.tokens ?? 0;
  return (
    <SystemWindow header="MEAL PLAN" subtitle="Plan today's meals before you eat." footer={<><b>RULE:</b> no snacking between meals. ~19 of 21 meals on plan; flexible meals count as on plan.</>}>
      <div className="rew" style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
        <span className="chip c-cyan">Plan +{MEAL_XP.plan} XP</span>
        <span className="chip c-teal">Eat it +{MEAL_XP.eat} XP</span>
        <span className="chip g">On plan +{MEAL_XP.onPlan} XP</span>
      </div>
      <div className="grid3" style={{ marginTop: 10 }}>
        <div className="tile"><div className="t-l">Flexible</div><div className="t-v num">{flexUsed}<small>/{TREATS_PER_WEEK}</small></div><div className="t-s">this week</div></div>
        <div className="tile"><div className="t-l">On-plan days</div><div className="t-v num">{onPlanDays}<small>/{REWARD_DAYS}</small></div><div className="t-s">for a reward</div></div>
        <div className="tile"><div className="t-l">Reward meals</div><div className="t-v num c-gold">{tokens}</div><div className="t-s">+{MEAL_XP.reward} XP each</div></div>
      </div>
      <Goal>TODAY</Goal>
      {meals.length === 0 && <p className="sub center">No meals planned yet. Pick a dish below.</p>}
      {meals.map((m) => (
        <div key={m.id} className={`meal ${m.eatenAt ? 'done' : ''}`}>
          <span className="cbx" aria-hidden="true">{m.eatenAt ? '✓' : ''}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="c-n">{m.name}{m.reward ? <span className="chip g" style={{ marginLeft: 6 }}>REWARD</span> : m.treat ? <span className="chip c-vio" style={{ marginLeft: 6 }}>FLEX</span> : null}</div>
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
      <Button full style={{ marginTop: 10 }} aria-pressed={!!s.today.offPlan} onClick={() => void s.setOffPlan(!s.today.offPlan)}>
        {s.today.offPlan ? 'Logged: off plan today ✓ (tap to undo)' : 'I ate off plan today'}
      </Button>
      <p className="it-d center" style={{ marginTop: 6 }}>Honest logs never cost XP. {menuRule ? `${MENU_DEVIATION_DAYS} off-plan days in a row open the Penalty Zone (a 15-min walk, never less food). A Reward meal is never off plan.` : 'The off-plan rule is off for you: just log, no penalty.'}{menuRule && (s.game.menuRun ?? 0) > 0 ? ` Off-plan run: ${s.game.menuRun} day${s.game.menuRun === 1 ? '' : 's'} before today.` : ''}</p>
    </SystemWindow>
  );
}
