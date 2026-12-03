import { Multi, Pick } from '@/components/survey/Choice';
import type { ExerciseFreq, Flex, Minutes, Sensitive, Stairs, TypicalDay, WalkFreq, WorkSchedule } from '@/engine/survey';
import type { StepProps } from '../steps';
import { useSurvey } from './common';

/** Survey 3: how active they are now. Sets the activity factor, starting fitness and joint care. */
export function ActivityStep(p: StepProps) {
  const [a, set] = useSurvey(p);
  return (
    <>
      <Pick<ExerciseFreq> q="How often do you exercise now?" grid value={a.exercise} onChange={(v) => set({ exercise: v })} opts={[
        { value: 'daily', label: 'Almost every day' }, { value: 'weekly', label: 'A few times a week' }, { value: 'monthly', label: 'A few times a month' }, { value: 'never', label: 'Rarely or never' },
      ]} />
      <Pick<WalkFreq> q="How often do you walk for 15+ minutes?" grid value={a.walks} onChange={(v) => set({ walks: v })} opts={[
        { value: 'daily', label: 'Almost every day' }, { value: '3to4', label: '3–4 times a week' }, { value: '1to2', label: '1–2 times a week' }, { value: 'rarely', label: 'About once a month' },
      ]} />
      <Pick<Stairs> q="How do you feel after climbing stairs?" grid value={a.stairs} onChange={(v) => set({ stairs: v })} opts={[
        { value: 'veryOut', label: 'Very out of breath' }, { value: 'slightlyOut', label: 'A little out of breath' }, { value: 'okOne', label: 'Fine after one flight' }, { value: 'fineMany', label: 'Fine after several flights' },
      ]} />
      <Pick<Flex> q="How flexible are you?" grid value={a.flex} onChange={(v) => set({ flex: v })} opts={[
        { value: 'good', label: 'Pretty flexible' }, { value: 'starting', label: 'Just getting started' }, { value: 'poor', label: 'Not very' }, { value: 'unsure', label: 'Not sure' },
      ]} />
      <Multi<Sensitive> q="Do any of these bother you?" help="Each one switches on a safety rule for you: low-impact legs for knees, spine-neutral core for the back." value={a.sensitive} onChange={(v) => set({ sensitive: v })} opts={[
        { value: 'knees', label: 'Sensitive knees' }, { value: 'back', label: 'Sensitive back' },
      ]} />
      <Pick<TypicalDay> q="What is a normal day like?" value={a.day} onChange={(v) => set({ day: v })} opts={[
        { value: 'sitting', label: 'Mostly sitting' }, { value: 'breaks', label: 'Sitting, with active breaks' }, { value: 'onFeet', label: 'On my feet most of the day' },
      ]} />
      <Pick<WorkSchedule> q="What are your working hours?" grid value={a.work} onChange={(v) => set({ work: v })} opts={[
        { value: 'nineFive', label: 'Regular daytime' }, { value: 'flexible', label: 'Flexible hours' }, { value: 'night', label: 'Night shifts' }, { value: 'notWorking', label: 'Not working now' },
      ]} />
      <Pick<Minutes> q="How much time can you train most days?" grid value={a.minutes} onChange={(v) => set({ minutes: v })} help="Gates and the Daily Quest fit around this. Short days still count." opts={[
        { value: 10, label: '10 minutes' }, { value: 20, label: '20 minutes' }, { value: 30, label: '30 minutes' }, { value: 45, label: '45+ minutes' },
      ]} />
    </>
  );
}
