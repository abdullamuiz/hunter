import { useHunter } from '@/store/useHunter';
import { Multi, Pick } from '@/components/survey/Choice';
import { Toggle } from '@/components/Toggle';
import { NumField } from '@/screens/onboarding/fields';
import { emptySurvey, type Avoid, type Diet, type LifeStage, type SurveyAnswers } from '@/engine/survey';
import { minWeeks, monthsSince, newPostpartum, ppStatus, type Delivery } from '@/engine/postpartum';
import { STOP_SIGNS } from '@/screens/onboarding/survey/LifeStageStep';

/** Settings · Your plan: diet for the dish builder and, for women, life stage and the recovery program. */
export function PlanSettings() {
  const s = useHunter();
  const day = s.today.date;
  const a: SurveyAnswers = s.profile.survey ?? emptySurvey();
  const setSurvey = (p: Partial<SurveyAnswers>) => void s.updateProfile({ survey: { ...a, ...p } });
  const pp = s.profile.postpartum;
  const stage = (v: LifeStage) => void s.setLifeStage(v, v === 'postpartum' && !pp ? newPostpartum(day, 0) : undefined);
  return (
    <>
      <Pick<Diet> q="Diet" grid value={a.diet ?? 'everything'} onChange={(v) => setSurvey({ diet: v })} help="The Meal Plan dish builder shows only foods that fit." opts={[
        { value: 'everything', label: 'Everything' }, { value: 'mediterranean', label: 'Fish & veg' }, { value: 'pescatarian', label: 'Pescatarian' },
        { value: 'vegetarian', label: 'Vegetarian' }, { value: 'vegan', label: 'Vegan' }, { value: 'lowCarb', label: 'Low-carb' },
      ]} />
      <Multi<Avoid> q="Avoid" value={a.avoid} onChange={(v) => setSurvey({ avoid: v })} opts={[{ value: 'lactose', label: 'Lactose' }, { value: 'gluten', label: 'Gluten' }]} />
      {s.profile.sex === 'female' && (
        <>
          <Pick<LifeStage> q="Life stage" value={a.lifeStage} onChange={stage} opts={[
            { value: 'none', label: 'None of these' }, { value: 'postpartum', label: 'I have given birth', desc: 'Recovery program, 30-minute sessions.' }, { value: 'pregnant', label: 'I am pregnant', desc: 'Gentle mode.' },
          ]} />
          {a.lifeStage === 'postpartum' && pp && (
            <>
              <p className="note" role="status" style={{ textAlign: 'left' }}>Status: {({ early: 'healing time, gentle only', awaiting: 'waiting for your clearance', check: 'cleared, recovery check next', active: 'in the 28-day program', graduated: 'graduated' } as const)[ppStatus(pp, day)]}.</p>
              <NumField label="Months since birth" step={0.5} min={0} value={monthsSince(pp, day)} onChange={(v) => Number.isFinite(v) && v >= 0 && void s.updatePostpartum({ deliveredOn: newPostpartum(day, v).deliveredOn })} />
              <Pick<Delivery> q="Delivery" grid value={pp.delivery} onChange={(v) => void s.updatePostpartum({ delivery: v })} opts={[{ value: 'vaginal', label: 'Vaginal' }, { value: 'csection', label: 'C-section' }]} />
              <Toggle checked={pp.cleared} onChange={(v) => void s.updatePostpartum({ cleared: v })} label="Cleared by my doctor or midwife" detail={`Usually at the ${minWeeks(pp.delivery)}-week check. Workouts stay locked without it.`} />
              <Toggle checked={pp.breastfeeding} onChange={(v) => void s.updatePostpartum({ breastfeeding: v })} label="Breastfeeding" detail="Calories stay at 1,800 or more with a small deficit." />
              <Pick<1 | 2 | 3> q="Sessions a day (each ≤ 30 min)" grid value={pp.sessionsPerDay} onChange={(v) => void s.updatePostpartum({ sessionsPerDay: v })} opts={[{ value: 1, label: '1' }, { value: 2, label: '2' }, { value: 3, label: '3' }]} />
              <Pick<'home' | 'gym'> q="Where you train" grid value={pp.track} onChange={(v) => void s.updatePostpartum({ track: v })} opts={[{ value: 'home', label: 'Home' }, { value: 'gym', label: 'Gym' }]} />
              <p className="it-d">{STOP_SIGNS}</p>
            </>
          )}
        </>
      )}
    </>
  );
}
