import { Pick } from '@/components/survey/Choice';
import { Toggle } from '@/components/Toggle';
import { NumField } from '../fields';
import { minWeeks, monthsSince, newPostpartum, weeksSince, type Delivery, type Postpartum } from '@/engine/postpartum';
import type { LifeStage } from '@/engine/survey';
import { useHunter } from '@/store/useHunter';
import type { StepProps } from '../steps';
import { useSurvey } from './common';

export const STOP_SIGNS = 'Stop and call your doctor or midwife if you have pain, bleeding that gets heavier or changes colour, leaking, heaviness or a bulge, dizziness, or a C-section scar that pulls, weeps or reddens.';

export const ppReady = (stage: LifeStage, pp: Postpartum | undefined, months: number) =>
  stage !== 'postpartum' || (!!pp && !!pp.ack && Number.isFinite(months) && months >= 0 && months <= 60);

/** Women only: pregnancy or a recent birth switches on the recovery plan, with a doctor-clearance check. */
export function LifeStageStep(p: StepProps) {
  const today = useHunter((s) => s.today.date);
  const [a, set] = useSurvey(p);
  const pp = p.d.postpartum;
  const months = pp ? monthsSince(pp, today) : NaN;
  const setPp = (patch: Partial<Postpartum>) => p.up({ postpartum: { ...(pp ?? newPostpartum(today, 0)), ...patch } });
  const stage = (s: LifeStage) => {
    set({ lifeStage: s });
    if (s === 'postpartum' && !pp) p.up({ survey: { ...a, lifeStage: s }, postpartum: { ...newPostpartum(today, 0), deliveredOn: today } });
  };
  const weeks = pp ? weeksSince(pp, today) : 0;
  const tooSoon = pp ? weeks < minWeeks(pp.delivery) : false;
  return (
    <>
      <p className="sub center">Pregnancy and the months after birth change what is safe. This keeps your plan right for your body. Private.</p>
      <Pick<LifeStage> q="Does any of these apply to you now?" value={a.lifeStage} onChange={stage} opts={[
        { value: 'none', label: 'None of these' },
        { value: 'postpartum', label: 'I have given birth', desc: 'Any time in the last few years: a recovery plan rebuilds your core and pelvic floor first.' },
        { value: 'pregnant', label: 'I am pregnant', desc: 'Walks, water and logging only. Your midwife or doctor guides exercise.' },
      ]} />
      {a.lifeStage === 'pregnant' && (
        <p className="mono c-red" role="status" style={{ fontSize: 12, marginTop: 10 }}>[SYSTEM] No tests, no fasting and no Gates while you are pregnant. The Daily Quest becomes a gentle walk and breathing. Ask your midwife or doctor before any new exercise.</p>
      )}
      {a.lifeStage === 'postpartum' && pp && (
        <>
          <NumField label="Months since you gave birth" step={0.5} min={0} value={months} help="Use decimals for weeks: 1.5 months is about 6½ weeks."
            onChange={(v) => setPp({ deliveredOn: newPostpartum(today, Number.isFinite(v) ? v : 0).deliveredOn })} />
          <Pick<Delivery> q="How was your baby delivered?" grid value={pp.delivery} onChange={(v) => setPp({ delivery: v })} opts={[{ value: 'vaginal', label: 'Vaginal birth' }, { value: 'csection', label: 'C-section' }]} />
          <Pick<'yes' | 'no'> q="Has your doctor or midwife cleared you to exercise?" help={`Usually at the ${minWeeks(pp.delivery)}-week check${pp.delivery === 'csection' ? ' after a C-section' : ''}. Until then the plan is gentle walks and breathing only.`}
            grid value={pp.cleared ? 'yes' : 'no'} onChange={(v) => setPp({ cleared: v === 'yes' })} opts={[{ value: 'yes', label: 'Yes, I am cleared' }, { value: 'no', label: 'Not yet' }]} />
          {tooSoon && <p className="mono c-red" role="status" style={{ fontSize: 12 }}>[SYSTEM] It is under {minWeeks(pp.delivery)} weeks since the birth. Workouts unlock after your check-up; until then, gentle walks and breathing only.</p>}
          {!tooSoon && !pp.cleared && <p className="mono c-gold" role="status" style={{ fontSize: 12 }}>[SYSTEM] Workouts stay locked until you confirm your clearance. You can confirm later in Settings.</p>}
          <Toggle checked={pp.breastfeeding} onChange={(v) => setPp({ breastfeeding: v })} label="I am breastfeeding" detail="Keeps calories higher (about +400 a day) and the deficit small. Feed or pump before training." />
          <Pick<1 | 2 | 3> q="How many sessions a day would you like?" help="Each session is 30 minutes or less. Only one a day is a strength workout; the others are walks or mobility. Short sleep drops it to one." grid
            value={pp.sessionsPerDay} onChange={(v) => setPp({ sessionsPerDay: v })} opts={[{ value: 1, label: '1 session' }, { value: 2, label: '2 sessions' }, { value: 3, label: '3 sessions' }]} />
          <Pick<'home' | 'gym'> q="Where will you train?" grid value={pp.track} onChange={(v) => setPp({ track: v })} opts={[{ value: 'home', label: 'At home', desc: 'Mat, bands, a chair, light dumbbells.' }, { value: 'gym', label: 'At a gym', desc: 'Machines, cables, dumbbells.' }]} />
          <div className="win" style={{ padding: 12, marginTop: 14 }}>
            <p className="it-d" style={{ margin: 0 }}>{STOP_SIGNS}</p>
            <Toggle checked={!!pp.ack} onChange={(v) => setPp({ ack: v })} label="I understand and will follow my doctor’s advice" />
          </div>
        </>
      )}
    </>
  );
}
