import { Multi, Pick } from '@/components/survey/Choice';
import { eatWindowFrom, type Avoid, type Breakfast, type Diet, type Dinner, type Lunch } from '@/engine/survey';
import type { StepProps } from '../steps';
import { useSurvey } from './common';

/** Survey 5: meal times set the eating window; the diet filters the Meal Plan dish builder. */
export function FoodStep(p: StepProps) {
  const [a, set] = useSurvey(p);
  const win = eatWindowFrom(a);
  return (
    <>
      <Pick<Breakfast> q="When do you usually have breakfast?" grid value={a.breakfast} onChange={(v) => set({ breakfast: v })} opts={[
        { value: '6to8', label: '6–8 am' }, { value: '8to10', label: '8–10 am' }, { value: '10to12', label: '10 am–noon' }, { value: 'skip', label: 'I skip it' },
      ]} />
      <Pick<Lunch> q="And lunch?" grid value={a.lunch} onChange={(v) => set({ lunch: v })} opts={[
        { value: '10to12', label: '10 am–noon' }, { value: '12to14', label: 'Noon–2 pm' }, { value: '14to16', label: '2–4 pm' }, { value: 'skip', label: 'I skip it' },
      ]} />
      <Pick<Dinner> q="And dinner?" grid value={a.dinner} onChange={(v) => set({ dinner: v })} opts={[
        { value: '16to18', label: '4–6 pm' }, { value: '18to20', label: '6–8 pm' }, { value: '20to22', label: '8–10 pm' }, { value: 'skip', label: 'I skip it' },
      ]} />
      {win && <p className="note" role="status">Your eating window starts as {win.start}–{win.end}. Change it any time in Settings.</p>}
      <Pick<Diet> q="How do you eat?" value={a.diet} onChange={(v) => set({ diet: v })} opts={[
        { value: 'everything', label: 'I eat everything', desc: 'Meat, fish, eggs, dairy, grains.' },
        { value: 'mediterranean', label: 'Mostly fish and vegetables', desc: 'Plenty of seafood, vegetables and grains.' },
        { value: 'pescatarian', label: 'Pescatarian', desc: 'No meat, but fish and seafood.' },
        { value: 'vegetarian', label: 'Vegetarian', desc: 'No meat or fish. Eggs and dairy are fine.' },
        { value: 'vegan', label: 'Vegan', desc: 'No animal products.' },
        { value: 'lowCarb', label: 'Low-carb', desc: 'Few starches: rice, roti and potatoes are left out.' },
      ]} />
      <Multi<Avoid> q="Anything you avoid?" value={a.avoid} onChange={(v) => set({ avoid: v })} opts={[{ value: 'lactose', label: 'Lactose (dairy)' }, { value: 'gluten', label: 'Gluten' }]} />
    </>
  );
}
