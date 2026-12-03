import { Multi, Pick } from '@/components/survey/Choice';
import type { Craving, Energy, Habit, LifeEvent, Sleep, Water } from '@/engine/survey';
import type { StepProps } from '../steps';
import { useSurvey } from './common';

/** Survey 4: energy, sleep, water and the habits around food. Used only to tune tips and targets. */
export function LifestyleStep(p: StepProps) {
  const [a, set] = useSurvey(p);
  return (
    <>
      <Pick<Energy> q="How is your energy during the day?" grid value={a.energy} onChange={(v) => set({ energy: v })} opts={[
        { value: 'low', label: 'Low most of the day' }, { value: 'slump', label: 'Slump after lunch' }, { value: 'dragging', label: 'Dragging before meals' }, { value: 'steady', label: 'High and steady' },
      ]} />
      <Pick<Sleep> q="How much do you usually sleep?" grid value={a.sleep} onChange={(v) => set({ sleep: v })} opts={[
        { value: 'lt5', label: 'Under 5 hours' }, { value: '5to6', label: '5–6 hours' }, { value: '7to8', label: '7–8 hours' }, { value: 'gt8', label: 'Over 8 hours' },
      ]} />
      <Pick<Water> q="How much water do you drink a day?" help="One glass is about 250 ml." grid value={a.water} onChange={(v) => set({ water: v })} opts={[
        { value: 'coffeeOnly', label: 'Mostly tea or coffee' }, { value: 'two', label: 'About 2 glasses' }, { value: 'twoToSix', label: '2–6 glasses' }, { value: 'sixPlus', label: 'More than 6' },
      ]} />
      <Multi<Habit> q="Any of these habits?" value={a.habits} onChange={(v) => set({ habits: v })} opts={[
        { value: 'emotional', label: 'Stress or boredom eating' }, { value: 'overeating', label: 'Big portions' }, { value: 'lateNight', label: 'Late-night snacking' }, { value: 'skipping', label: 'Skipping meals' },
      ]} />
      <Multi<Craving> q="What do you crave most?" value={a.cravings} onChange={(v) => set({ cravings: v })} opts={[
        { value: 'sweet', label: 'Sweet things' }, { value: 'salty', label: 'Salty snacks' }, { value: 'fastFood', label: 'Fast food' }, { value: 'soda', label: 'Soda' },
      ]} />
      <Multi<LifeEvent> q="Has anything led to weight gain in recent years?" value={a.lifeEvents} onChange={(v) => set({ lifeEvents: v })} opts={[
        { value: 'work', label: 'Work pressure' }, { value: 'family', label: 'Busy family life' }, { value: 'stress', label: 'A stressful time' }, { value: 'breakup', label: 'A breakup or loss' },
        { value: 'money', label: 'Money worries' }, { value: 'aging', label: 'Slower metabolism with age' }, { value: 'injury', label: 'Injury or illness' },
        ...(p.d.sex === 'female' ? [{ value: 'pregnancy' as const, label: 'Pregnancy' }] : []),
      ]} />
    </>
  );
}
