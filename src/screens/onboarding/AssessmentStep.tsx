import { BASE_TESTS, trackFor } from '@/engine/program';
import { EXTRA_TESTS, placeHunter } from '@/engine/placement';
import { needsClearance } from '@/engine/healthFlags';
import { bodyInput } from '@/store/actions/placement';
import { useHunter } from '@/store/useHunter';
import { NumField } from './fields';
import type { StepProps } from './steps';

export const BASE_HELP: Record<string, string> = {
  push: 'Hands on a sturdy table edge, body straight, chest to the edge, full lockout. Count clean reps only.',
  pull: 'No bar: lie under a sturdy table, knees bent, grip the edge and pull your chest up to it. With a bar: hang with straight arms and count seconds.',
  squat: 'Feet shoulder-width, sit your hips back to chair height, stand tall. Stop at any pain above 2/10.',
  hinge: 'On your back, feet flat. Squeeze your glutes to lift your hips to a straight line, lower with control.',
  core: 'Forearms under shoulders, body in a straight line. Stop the clock when your hips sag or lift.',
};

/** The Hunter Assessment: sets starting steps and an estimated placement (confirmed by a 7-day trial). */
export function AssessmentStep({ d, up }: StepProps) {
  const profile = useHunter((s) => s.profile);
  const set = (k: string, v: number) => up({ baseTests: { ...d.baseTests, [k]: Number.isFinite(v) ? v : 0 } });
  const est = placeHunter(bodyInput({ ...profile, ...d }, [], null), d.baseTests, trackFor(d.equipment) === 'bar');
  return (
    <>
      <p className="sub">Do each test once, rested, with good form. Stop at 2 reps before failure or at any pain above 2/10. Not sure? Enter 0: the plan starts gently.</p>
      {needsClearance(d.healthFlags) && <p className="mono c-red" style={{ fontSize: 12, marginTop: 6 }}>[SYSTEM] Your health check asks for a doctor’s OK first. Stay well below your limit, or enter 0.</p>}
      <div className="lbl" style={{ marginTop: 14, marginBottom: 6 }}>Starting steps</div>
      {Object.entries(BASE_TESTS).map(([k, t]) => (
        <NumField key={k} label={t.label} step={1} min={0} value={d.baseTests[k] ?? 0} onChange={(v) => set(k, v)} help={BASE_HELP[k]} />
      ))}
      <div className="lbl" style={{ marginTop: 16, marginBottom: 6 }}>Placement tests</div>
      <p className="it-d">Fit already? These decide if you can start above Rank E. Leave them at 0 to skip.</p>
      {Object.entries(EXTRA_TESTS).map(([k, t]) => (
        <NumField key={k} label={t.label} step={k === 'walk1k' ? 0.5 : 1} min={0} value={d.baseTests[k] ?? 0} onChange={(v) => set(k, v)} help={t.help} />
      ))}
      <div className="win" style={{ padding: '10px 12px', marginTop: 12 }} role="status">
        <div className="sys"><p><span>[PLACEMENT]</span>Estimate: Rank {est.rank} (body {est.body}, strength {est.strength}).</p></div>
        <p className="it-d" style={{ marginTop: 4 }}>{est.rank === 'E'
          ? 'You start at Rank E, like every hunter who rises from the bottom.'
          : `You start at E. Over the next 7 days the System watches: weigh-ins, a waist log, Daily Quests and a retest inside the app. Then you are placed at up to Rank ${est.rank}.`}</p>
      </div>
    </>
  );
}
