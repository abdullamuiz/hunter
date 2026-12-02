import { cleanUsername, validUsername } from '@/lib/avatar';
import { Camera, Dumbbell, WaterDrop, ShieldCheck, Target, TrendingUp } from '@/components/icons';
import { Emblem } from '@/components/Emblem';
import { Segmented } from '@/components/Segmented';
import { Toggle } from '@/components/Toggle';
import { isCloudConfigured } from '@/cloud/config';
import { BASE_TESTS } from '@/engine/program';
import { DISCLAIMER } from '@/engine/guardrails';
import type { Equipment } from '@/engine/types';
import type { OnboardingData } from '@/store/actions/profile';
import { NumField, TextField } from './fields';

export interface StepProps { d: OnboardingData; up: (p: Partial<OnboardingData>) => void }

export function Alert() {
  return (
    <>
      <div style={{ display: 'grid', placeItems: 'center', margin: '8px 0 12px' }}><Emblem size={72} /></div>
      <p className="sub center">You have been chosen. Every other hunter is locked at their awakening rank. Only you can level up — through real results.</p>
      <p className="sub center" style={{ marginTop: 8 }}>You start as the weakest hunter: Rank E.</p>
    </>
  );
}

export function Registration({ d, up, onGuest, onGoogle }: StepProps & { onGuest: () => void; onGoogle: () => void }) {
  const cloud = isCloudConfigured();
  const bad = !!d.username && !validUsername(d.username);
  return (
    <>
      <TextField label="Hunter name" value={d.hunterName} onChange={(v) => up({ hunterName: v })} />
      <TextField label="Username (optional)" value={d.username ?? ''} placeholder="e.g. shadow_muiz" onChange={(v) => up({ username: cleanUsername(v) || undefined })} />
      {d.username && !validUsername(d.username) && <p className="mono c-red" style={{ fontSize: 11 }}>[SYSTEM] 3–20 characters: a–z, 0–9, _ or .</p>}
      <button type="button" className="btn p full" style={{ marginTop: 14 }} disabled={!cloud || bad} onClick={onGoogle}>Sign in with Google</button>
      {!cloud && <p className="note">Cloud not configured yet — sign-in and Guilds switch on once Firebase is set up. Guest mode works fully offline.</p>}
      <button type="button" className="btn full" style={{ marginTop: 8 }} disabled={bad} onClick={onGuest}>Continue as guest</button>
    </>
  );
}

export function ProfileStep({ d, up }: StepProps) {
  return (
    <>
      <div className="grid3" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <NumField label="Height" unit="cm" step={1} value={d.heightCm} onChange={(v) => up({ heightCm: v })} />
        <NumField label="Age" step={1} value={d.age} onChange={(v) => up({ age: v })} />
        <NumField label="Weight" unit="kg" value={d.startWeightKg} onChange={(v) => up({ startWeightKg: v })} />
        <NumField label="Waist" unit="cm" value={d.startWaistCm} onChange={(v) => up({ startWaistCm: v })} />
        <NumField label="Goal weight" unit="kg" value={d.goalWeightKg} onChange={(v) => up({ goalWeightKg: v })} />
        <NumField label="Activity factor" step={0.05} value={d.activityFactor} onChange={(v) => up({ activityFactor: v })} />
      </div>
      <div className="fld"><span className="fl">Sex (for calorie maths)</span><Segmented label="Sex" value={d.sex} onChange={(v) => up({ sex: v })} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} /></div>
      <div className="fld"><span className="fl">Goal type</span><Segmented label="Goal type" value={d.goalType} onChange={(v) => up({ goalType: v })} options={[{ value: 'lose', label: 'Lose fat' }, { value: 'recomp', label: 'Recomp' }]} /></div>
    </>
  );
}

export function HealthStep({ d, up }: StepProps) {
  const f = d.healthFlags;
  const set = (p: Partial<typeof f>) => up({ healthFlags: { ...f, ...p } });
  return (
    <>
      <p className="sub">Private — never shared with friends. These switch on the safety guardrails for you only.</p>
      <Toggle checked={f.gout} onChange={(v) => set({ gout: v })} label="Gout history" detail="Water, purine and weight-rate guardrails" />
      <Toggle checked={f.knee} onChange={(v) => set({ knee: v })} label="Knee issues" detail="Low-impact legs, running gate" />
      <Toggle checked={f.nerve} onChange={(v) => set({ nerve: v })} label="Nerve tingling / numbness" detail="Thigh-nerve care, safer core moves" />
      <TextField label="Other (optional)" value={f.other} onChange={(v) => set({ other: v })} />
    </>
  );
}

export function WhyStep({ d, up }: StepProps) {
  return (
    <>
      <TextField area label="Your Why" value={d.why} placeholder="Why does this matter?" onChange={(v) => up({ why: v })} />
      <TextField area label="The Bad Ending" value={d.badEnding} placeholder="What happens if nothing changes?" onChange={(v) => up({ badEnding: v })} />
      <p className="note">Your Why appears after a missed day. The Bad Ending appears if a streak breaks.</p>
    </>
  );
}

export function FrameStep({ d, up }: StepProps) {
  return (
    <>
      <p className="sub">Stand in front of a mirror. Compare the width of your collarbones with your hip bones.</p>
      <div style={{ marginTop: 10 }}>
        <Segmented label="Frame" value={d.frame} onChange={(v) => up({ frame: v })} options={[{ value: 'V', label: 'V · shoulders wider' }, { value: 'H', label: 'H · about equal' }, { value: 'A', label: 'A · hips wider' }]} />
      </div>
    </>
  );
}

const EQ: { id: Equipment; label: string }[] = [
  { id: 'pullup_bar', label: 'Pull-up bar (home)' }, { id: 'park_bar', label: 'Park bar nearby' }, { id: 'table', label: 'Sturdy table' },
  { id: 'chair', label: 'Chair' }, { id: 'backpack', label: 'Backpack (for load)' }, { id: 'band', label: 'Resistance band' },
];

export function EquipmentStep({ d, up }: StepProps) {
  const toggle = (id: Equipment, on: boolean) => up({ equipment: on ? [...d.equipment, id] : d.equipment.filter((x) => x !== id) });
  return <>{EQ.map((e) => <Toggle key={e.id} checked={d.equipment.includes(e.id)} onChange={(v) => toggle(e.id, v)} label={e.label} />)}</>;
}

export function TestStep({ d, up }: StepProps) {
  return (
    <>
      <p className="sub">Do each test once, with good form. Stop if pain goes above 2/10. Your results set your starting step on each skill tree.</p>
      {Object.entries(BASE_TESTS).map(([tree, t]) => (
        <NumField key={tree} label={t.label} step={1} min={0} value={d.baseTests[tree] ?? 0} onChange={(v) => up({ baseTests: { ...d.baseTests, [tree]: Number.isFinite(v) ? v : 0 } })} />
      ))}
    </>
  );
}

export function PhotoStep({ onPhoto, count }: { onPhoto: (pose: string, f: File) => void; count: number }) {
  return (
    <>
      <p className="sub">Episode 1 photos (optional). Stored only on this device — never uploaded.</p>
      {['front', 'side', 'back'].map((pose) => (
        <label key={pose} className="how" style={{ cursor: 'pointer' }}>
          <span className="ic"><Camera size={20} /></span>
          <span className="it-t"><span className="it-n" style={{ display: 'block', textTransform: 'capitalize' }}>{pose}</span></span>
          <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label={`${pose} photo`} onChange={(e) => e.target.files?.[0] && onPhoto(pose, e.target.files[0])} />
        </label>
      ))}
      <p className="note">{count} photo{count === 1 ? '' : 's'} saved</p>
    </>
  );
}

export function HowStep() {
  const rows = [
    { Icon: ShieldCheck, t: 'Daily Quest', d: 'Four counters every day. Claim before 04:00 or enter the Penalty Zone.' },
    { Icon: Target, t: 'Gates', d: 'Every workout is a gate across the atolls.' },
    { Icon: WaterDrop, t: 'Vitals', d: 'Water and safe fasting (Stealth Mode) earn XP.' },
    { Icon: TrendingUp, t: 'Rank up for real', d: 'Rank only moves with real results — weight, waist, strength, streak.' },
    { Icon: Dumbbell, t: 'Shop', d: 'Gold buys real rewards. Strength is never for sale.' },
  ];
  return (
    <>
      {rows.map(({ Icon, t, d }) => (
        <div key={t} className="how"><span className="ic"><Icon size={20} /></span><span className="it-t"><b style={{ display: 'block' }}>{t}</b><span className="it-d">{d}</span></span></div>
      ))}
      <p className="note" style={{ marginTop: 12 }}>{DISCLAIMER}</p>
    </>
  );
}
