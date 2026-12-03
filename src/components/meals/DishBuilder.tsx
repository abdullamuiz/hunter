import { useState } from 'react';
import { Sheet } from '@/components/Sheet';
import { Button } from '@/components/Button';
import { Toggle } from '@/components/Toggle';
import { TextField } from '@/screens/onboarding/fields';
import { FOODS } from '@/data';
import { checkDish, foodsIn, purineFlags } from '@/engine/meals';
import { excludedFoods } from '@/engine/survey';
import type { Dish } from '@/engine/types';
import { useHunter } from '@/store/useHunter';
import { GROUP_TONE } from './FoodChips';

interface Props { open: boolean; dish?: Dish; onClose: () => void }

/** Build or edit a dish: name, treat switch, then pick foods group by group. Live rule check. */
export function DishBuilder({ open, dish, onClose }: Props) {
  const save = useHunter((s) => s.saveDish);
  const remove = useHunter((s) => s.deleteDish);
  const gout = useHunter((s) => s.profile.healthFlags.gout);
  const survey = useHunter((s) => s.profile.survey);
  const [all, setAll] = useState(false);
  const skip = all ? new Set<string>() : excludedFoods(survey?.diet, survey?.avoid);
  const [name, setName] = useState(dish?.name ?? '');
  const [treat, setTreat] = useState(!!dish?.treat);
  const [picked, setPicked] = useState<string[]>(dish?.foods ?? []);
  const check = checkDish(name, picked, treat);
  const flags = purineFlags(picked, gout);
  const toggle = (id: string, group: string) =>
    setPicked((p) => {
      if (p.includes(id)) return p.filter((x) => x !== id);
      // One fat (and at most one carb) serving: picking another swaps it.
      if (group === 'fat' || group === 'carb') return [...p.filter((x) => foodsIn(group).every((f) => f.id !== x)), id];
      return [...p, id];
    });
  const submit = async () => {
    if (await save({ id: dish?.id, name, foods: picked, treat })) onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={dish ? 'EDIT DISH' : 'BUILD A DISH'}>
      <TextField label="Dish name" value={name} placeholder="e.g. Chicken potato bowl" onChange={setName} />
      <Toggle checked={treat} onChange={setTreat} label="Flexible meal (treat)" detail="Two a week are part of the plan: family dinner, takeaway, dessert. No food rules. Strong weeks earn an extra Reward Meal." />
      {!treat && (survey?.diet && survey.diet !== 'everything' || survey?.avoid.length) ? (
        <Toggle checked={all} onChange={setAll} label="Show every food" detail="Off: only foods that fit the diet you chose (change it in Settings)." />
      ) : null}
      {!treat && FOODS.groups.map((g) => (
        <fieldset key={g.id} className="fgroup">
          <legend><span className={`fdot ${GROUP_TONE[g.id]}`} aria-hidden="true" />{g.name} <span className="c-muted">· {check.counts[g.id]}</span></legend>
          <p className="it-d" style={{ margin: '0 0 6px' }}>{g.rule}</p>
          <div className="fpick">
            {foodsIn(g.id).filter((f) => !skip.has(f.id) || picked.includes(f.id)).map((f) => (
              <button key={f.id} type="button" className={`fopt ${GROUP_TONE[g.id]}`} aria-pressed={picked.includes(f.id)} onClick={() => toggle(f.id, g.id)}>
                {picked.includes(f.id) ? '✓ ' : ''}{f.name}{gout && f.purine === 'high' ? ' ⚠' : ''}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="sys" style={{ marginTop: 10 }} role="status">
        {check.ok ? <p><span>[SYSTEM]</span>Dish meets the rules.</p> : check.issues.map((i) => <p key={i} className="warn"><span>[RULE]</span>{i}</p>)}
        {flags.length > 0 && <p className="warn"><span>[GOUT]</span>Higher in purines: {flags.join(', ')}. Keep these to 1–2 days a week.</p>}
      </div>
      <Button variant="primary" full style={{ marginTop: 12 }} disabled={!check.ok} onClick={() => void submit()}>{dish ? 'Save changes' : 'Save dish'}</Button>
      {dish && <Button variant="ghost" full style={{ marginTop: 8 }} onClick={() => void remove(dish.id).then(onClose)}>Delete dish</Button>}
    </Sheet>
  );
}
