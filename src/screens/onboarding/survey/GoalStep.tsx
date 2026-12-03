import { Multi, Pick } from '@/components/survey/Choice';
import type { EventKind, ExtraGoal, MainGoal, Motivation } from '@/engine/survey';
import type { StepProps } from '../steps';
import { useSurvey } from './common';

const EVENTS: { value: EventKind; label: string }[] = [
  { value: 'none', label: 'Nothing soon' }, { value: 'vacation', label: 'Vacation' }, { value: 'wedding', label: 'Wedding' }, { value: 'holiday', label: 'Holiday or Eid' },
  { value: 'sport', label: 'Sporting event' }, { value: 'reunion', label: 'Reunion' }, { value: 'birthday', label: 'Birthday' }, { value: 'other', label: 'Something else' },
];

/** Survey 1: what they want, why, and anything to aim for. */
export function GoalStep(p: StepProps) {
  const [a, set] = useSurvey(p);
  const goals: { value: MainGoal; label: string; desc: string }[] = [
    { value: 'lose', label: 'Lose weight', desc: 'Drop body fat steadily and keep it off.' },
    { value: 'fit', label: 'Get fit and toned', desc: 'Keep my weight about the same, get stronger and fitter.' },
    { value: 'muscle', label: 'Build muscle and strength', desc: p.d.sex === 'female' ? 'Get strong, shapely and capable.' : 'Get bigger and stronger.' },
  ];
  return (
    <>
      <p className="sub center">A short survey so the System can build your plan. Everything here is private.</p>
      <Pick q="What is your main goal?" opts={goals} value={a.mainGoal} onChange={(v) => set({ mainGoal: v })} />
      <Multi<Motivation> q="What is driving you?" none={false} value={a.motivations} onChange={(v) => set({ motivations: v })} opts={[
        { value: 'confident', label: 'Feel confident in my body' }, { value: 'energy', label: 'More energy' }, { value: 'health', label: 'Protect my health' },
        { value: 'look', label: 'Look better' }, { value: 'clothes', label: 'Fit my clothes' }, { value: 'family', label: 'Keep up with family' },
      ]} />
      <Multi<ExtraGoal> q="What else do you hope to gain?" value={a.extraGoals} onChange={(v) => set({ extraGoals: v })} opts={[
        { value: 'strength', label: 'Strength' }, { value: 'posture', label: 'Better posture' }, { value: 'stress', label: 'Less stress' },
        { value: 'energy', label: 'Energy and mood' }, { value: 'flexibility', label: 'Flexibility' }, { value: 'sleep', label: 'Better sleep' },
      ]} />
      <Pick q="Any event coming up?" help="Something to look forward to helps. The System shows it with your goal; it never rushes a safe pace." grid opts={EVENTS} value={a.event} onChange={(v) => set({ event: v, eventDate: v === 'none' ? undefined : a.eventDate })} />
      {a.event !== 'none' && (
        <div className="fld">
          <label htmlFor="f-event-date">When is it? (optional)</label>
          <input id="f-event-date" className="inp" type="date" value={a.eventDate ?? ''} onChange={(e) => set({ eventDate: e.target.value || undefined })} />
        </div>
      )}
    </>
  );
}
