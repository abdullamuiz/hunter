import { Multi, Pick } from '@/components/survey/Choice';
import { NumField } from '@/screens/onboarding/fields';
import { PELVIC_SYMPTOMS, needsPhysio, type Gap, type PelvicSymptom, type PpCheck } from '@/engine/postpartum';

export const emptyCheck = (): PpCheck => ({ gap: 'lt2', tension: 'firm', symptoms: [], walkMin: 10 });
export const checkReady = (c: PpCheck, capacity: boolean) => !capacity || [c.bridges, c.sidePlankSec, c.balanceSec].every((v) => v !== undefined && Number.isFinite(v) && v >= 0);

const num = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.round(v)) : undefined);

/** The postpartum baseline: tummy-gap self-check, pelvic floor screen, walking, and (once cleared) three gentle tests. */
export function PpCheckForm({ value: c, onChange, capacity }: { value: PpCheck; onChange: (c: PpCheck) => void; capacity: boolean }) {
  const set = (p: Partial<PpCheck>) => onChange({ ...c, ...p });
  return (
    <>
      <div className="lbl" style={{ marginTop: 6 }}>1 · Tummy gap self-check</div>
      <ol className="swap-ideas" style={{ marginTop: 4 }}>
        <li>Lie on your back, knees bent, feet flat. Lift your top so you can see your belly.</li>
        <li>Place two fingers lengthwise just above your belly button. Breathe out and lift your head and shoulders a little.</li>
        <li>Feel how many fingers fit between the muscles, and whether it feels firm like a trampoline or soft. Check above, at and below the navel.</li>
      </ol>
      <Pick<Gap> q="How many fingers fit in the gap?" grid value={c.gap} onChange={(v) => set({ gap: v })} opts={[{ value: 'lt2', label: '1–2 fingers' }, { value: '2to25', label: 'About 2½' }, { value: 'gt25', label: 'More than 2½' }]} />
      <Pick<'firm' | 'soft'> q="How does the middle feel?" help="Firm tension matters more than the width: it means your deep core is taking load." grid value={c.tension} onChange={(v) => set({ tension: v })} opts={[{ value: 'firm', label: 'Firm, springy' }, { value: 'soft', label: 'Soft, fingers sink in' }]} />
      <div className="lbl" style={{ marginTop: 16 }}>2 · Pelvic floor screen</div>
      <Multi<PelvicSymptom> q="Do you notice any of these?" value={c.symptoms} onChange={(v) => set({ symptoms: v })} opts={PELVIC_SYMPTOMS.map((s) => ({ value: s.id, label: s.label }))} />
      <div className="lbl" style={{ marginTop: 16 }}>3 · Walking</div>
      <Pick<number> q="How long can you walk comfortably right now?" grid value={c.walkMin} onChange={(v) => set({ walkMin: v })} opts={[{ value: 5, label: '5 min' }, { value: 10, label: '10 min' }, { value: 20, label: '20 min' }, { value: 30, label: '30+ min' }]} />
      {capacity ? (
        <>
          <div className="lbl" style={{ marginTop: 16 }}>4 · Three gentle tests</div>
          <p className="note" style={{ textAlign: 'left' }}>Stop any test at leaking, heaviness, pain or doming, and enter what you managed.</p>
          <NumField label="Glute bridges in 60 seconds" step={1} min={0} value={c.bridges ?? NaN} onChange={(v) => set({ bridges: num(v) })} help="Slow and controlled: breathe out to lift, pause, lower. Count only good reps." />
          <NumField label="Knee side plank hold" unit="s" step={1} min={0} value={c.sidePlankSec ?? NaN} onChange={(v) => set({ sidePlankSec: num(v) })} help="On your side, knees bent, elbow under shoulder. Hold with steady breathing; enter your weaker side." />
          <NumField label="Single-leg balance" unit="s" step={1} min={0} value={c.balanceSec ?? NaN} onChange={(v) => set({ balanceSec: num(v) })} help="Eyes open, near a wall. Stop when the hip drops or you wobble. Weaker side, up to 30 s." />
        </>
      ) : (
        <p className="sub" style={{ marginTop: 12 }}>The three gentle strength tests unlock once you are past your check-up and cleared. You will find them on the Quest tab.</p>
      )}
      {needsPhysio(c) && (
        <p className="mono c-gold" role="status" style={{ fontSize: 12, marginTop: 10 }}>[SYSTEM] You can still start. The plan stays at Week 1–2 intensity, and a pelvic floor physiotherapist can help a lot: please book a check.</p>
      )}
    </>
  );
}
