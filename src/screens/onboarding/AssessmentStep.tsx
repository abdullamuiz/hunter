import { useEffect } from 'react';
import { estimatePlacement } from '@/engine/placement';
import { needsClearance } from '@/engine/healthFlags';
import { bmi, fatFromBmi } from '@/engine/physique';
import type { Baseline, BaselineMode, BodyCtx } from '@/engine/baseline';
import { bodyInput } from '@/store/actions/placement';
import { useHunter } from '@/store/useHunter';
import { HunterPose } from '@/components/character/HunterPose';
import { BaselineBuilder } from '@/components/baseline/BaselineBuilder';
import type { OnboardingData } from '@/store/actions/profile';
import type { StepProps } from './steps';
import { Segmented } from '@/components/Segmented';
import { RoutinePicker } from '@/components/training/RoutinePicker';
import { routineFromPicks, type TrainMode } from '@/engine/gymQuest';

const MODES: { mode: BaselineMode; name: string; text: string }[] = [
  { mode: 'home', name: 'No equipment', text: 'At home: push-ups, squats, sit-ups and gentler versions. A chair and a table help.' },
  { mode: 'gym', name: 'Gym', text: 'Machines and free weights: chest press, bench press, leg press, rows.' },
];

export const emptyBaseline = (mode: BaselineMode): Baseline => ({ mode, picks: [], rounds: 0, extraReps: 0 });
export const bodyCtx = (d: Pick<OnboardingData, 'startWeightKg' | 'heightCm' | 'age' | 'healthFlags' | 'equipment'>): BodyCtx =>
  ({ bmi: bmi(d.startWeightKg, d.heightCm), age: d.age, flags: d.healthFlags, equipment: d.equipment });

/** Step 1 of the baseline: home (no equipment) or gym, shown as the hunter doing the moves. */
export function BaselineModeStep({ d, up }: StepProps) {
  const fat = Math.max(0, fatFromBmi(bmi(d.startWeightKg, d.heightCm)));
  return (
    <>
      <p className="sub center">Where do you train? Your strength baseline is one 20-minute circuit, and your Daily Quest follows the same choice.</p>
      <div className="base-pick" role="radiogroup" aria-label="Baseline type">
        {MODES.map((o) => {
          const on = d.baseline?.mode === o.mode;
          return (
            <button key={o.mode} type="button" role="radio" aria-checked={on} className={`hp-card${on ? ' on' : ''}`}
              onClick={() => !on && up({ baseline: emptyBaseline(o.mode), training: { mode: o.mode, routine: d.training?.routine } })}>
              {o.mode === 'home' ? (
                <>
                  <HunterPose pose="pushup" sex={d.sex} fat={fat} height={68} animate={on} label="Your hunter doing push-ups" />
                  <HunterPose pose="situp" sex={d.sex} fat={fat} height={68} animate={on} label="Your hunter doing sit-ups" />
                </>
              ) : (
                <HunterPose pose="bench" sex={d.sex} fat={fat} height={140} animate={on} label="Your hunter on a bench press" />
              )}
              <span className="hp-name">{o.name}</span>
              <p>{o.text}</p>
              <span className="hp-check" aria-hidden="true">{on ? 'SELECTED' : 'TAP TO CHOOSE'}</span>
            </button>
          );
        })}
      </div>
      <p className="note">Either path can place you. Joined a gym later, or left one? Switch any time in Settings.</p>
    </>
  );
}

/** Step 2: build the circuit from safe moves, do it (timer) or later, and see the placement estimate. */
export function BaselineStep({ d, up }: StepProps) {
  const profile = useHunter((s) => s.profile);
  const b = d.baseline ?? emptyBaseline('home');
  const est = estimatePlacement(bodyInput({ ...profile, ...d }, [], null), b.rounds > 0 ? b : undefined);
  return (
    <>
      {needsClearance(d.healthFlags) && <p className="mono c-red" style={{ fontSize: 12, marginBottom: 6 }}>[SYSTEM] Your health check asks for a doctor’s OK first. Keep every round easy, or skip the test for now.</p>}
      <BaselineBuilder value={b} onChange={(x) => up({ baseline: x })} ctx={bodyCtx(d)} bodyKg={d.startWeightKg} sex={d.sex} />
      <div className="win" style={{ padding: '10px 12px', marginTop: 12 }} role="status">
        <div className="sys"><p><span>[PLACEMENT]</span>Estimate: Rank {est.rank} (body {est.body}, strength {b.rounds > 0 ? est.strength : 'after the test'}).</p></div>
        <p className="it-d" style={{ marginTop: 4 }}>{est.rank === 'E'
          ? 'You start at Rank E, like every hunter who rises from the bottom.'
          : `You start at E. Over the next 7 days the System watches: weigh-ins, a waist log, Daily Quests, and this circuit again inside the app. Then you are placed at up to Rank ${est.rank}.`}</p>
      </div>
    </>
  );
}

/** After the circuit: home (bodyweight) Daily Quest, or the gym set built from the hunter's own routine. */
export function QuestSetupStep({ d, up }: StepProps) {
  const t = d.training ?? { mode: d.baseline?.mode ?? 'home' };
  // Start the routine from the gym moves picked for the circuit.
  const prefill = () => t.routine && (t.routine.push.length + t.routine.legs.length + t.routine.core.length) > 0
    ? t.routine : routineFromPicks((d.baseline?.mode === 'gym' ? d.baseline.picks : []).map((p) => p.id));
  const setMode = (mode: TrainMode) => up({ training: { mode, routine: prefill() } });
  useEffect(() => { if (!d.training || (t.mode === 'gym' && !t.routine)) setMode(t.mode); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <Segmented label="Daily Quest set" value={t.mode} onChange={setMode} options={[{ value: 'home', label: 'Home (bodyweight)' }, { value: 'gym', label: 'Gym routine' }]} />
      {t.mode === 'home' ? (
        <p className="sub" style={{ marginTop: 12 }}>Your Daily Quest is push-ups, core, legs and a walk, sized for your rank. Every move has a gentler version. Join a gym later? Switch in Settings.</p>
      ) : (
        <div style={{ marginTop: 12 }}>
          <RoutinePicker value={t.routine} onChange={(routine) => up({ training: { mode: 'gym', routine } })} ctx={bodyCtx(d)} />
          <p className="note">Not at the gym one day? Tap “At home today” on the Daily Quest and the home set takes over for that day.</p>
        </div>
      )}
    </>
  );
}
