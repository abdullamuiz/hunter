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
import { FieldLabel, NumField, TextField } from './fields';
import { HealthFlagsForm } from '@/components/HealthFlagsForm';
import { needsClearance } from '@/engine/healthFlags';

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
      <Alert />
      <TextField label="Hunter name" value={d.hunterName} onChange={(v) => up({ hunterName: v })} help="The name the System calls you. Friends in your Guild see it on your hunter card." />
      <TextField label="Username (optional)" value={d.username ?? ''} placeholder="e.g. shadow_muiz" onChange={(v) => up({ username: cleanUsername(v) || undefined })}
        help="A short handle shown as @username: 3–20 characters, lowercase letters, numbers, _ or a dot. Optional." />
      {d.username && !validUsername(d.username) && <p className="mono c-red" style={{ fontSize: 11 }}>[SYSTEM] 3–20 characters: a–z, 0–9, _ or .</p>}
      <button type="button" className="btn p full" style={{ marginTop: 14 }} disabled={!cloud || bad} onClick={onGoogle}>Sign in with Google</button>
      {!cloud && <p className="note">Cloud not configured yet — sign-in and Guilds switch on once Firebase is set up. Guest mode works fully offline.</p>}
      <button type="button" className="btn full" style={{ marginTop: 8 }} disabled={bad} onClick={onGuest}>Continue as guest</button>
    </>
  );
}

export function HealthStep({ d, up }: StepProps) {
  return (
    <>
      <p className="sub">Private: never shared with friends. Answer like a gym intake form. Each switch turns on safety rules for you only.</p>
      <HealthFlagsForm flags={d.healthFlags} sex={d.sex} onChange={(f) => up({ healthFlags: f })} />
    </>
  );
}

export function WhyStep({ d, up }: StepProps) {
  return (
    <>
      <TextField area label="Your Why" value={d.why} placeholder="Why does this matter?" onChange={(v) => up({ why: v })}
        help="One or two honest lines: who or what you are doing this for. Example: “To keep up with my son on the beach.”" />
      <TextField area label="The Bad Ending" value={d.badEnding} placeholder="What happens if nothing changes?" onChange={(v) => up({ badEnding: v })}
        help="Where you end up in a year if nothing changes. Be specific, not harsh. Example: “Back at 90 kg and another gout attack.”" />
      <p className="note">Your Why appears after a missed day. The Bad Ending appears if a streak breaks.</p>
    </>
  );
}

export function SetupStep({ d, up }: StepProps) {
  return (
    <>
      <div className="fld">
        <FieldLabel as="span" label="Frame" help="Stand in front of a mirror. Compare the width of your collarbones with your hip bones. This only tunes which muscles the plan builds first." />
      </div>
      <div style={{ marginTop: 6 }}>
        <Segmented label="Frame" value={d.frame} onChange={(v) => up({ frame: v })} options={[{ value: 'V', label: 'V · shoulders wider' }, { value: 'H', label: 'H · about equal' }, { value: 'A', label: 'A · hips wider' }]} />
      </div>
      <div className="fld" style={{ marginTop: 16 }}>
        <FieldLabel as="span" label="Equipment you have" help="Switch on what you can use most days. No pull-up bar? The plan uses a table and towel rows instead until you get one." />
      </div>
      <EquipmentStep d={d} up={up} />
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
      {needsClearance(d.healthFlags) && <p className="mono c-red" style={{ fontSize: 12, marginTop: 6 }}>[SYSTEM] Your health check asks for a doctor’s OK first. Stop well before your limit, or enter 0 and the plan starts at step 1.</p>}
      {Object.entries(BASE_TESTS).map(([tree, t]) => (
        <NumField key={tree} label={t.label} step={1} min={0} help="Count only clean reps (or seconds) with full range. Stop at 2 reps before failure or at any pain above 2/10. Not sure? Enter 0: the plan starts gently and moves you up."  value={d.baseTests[tree] ?? 0} onChange={(v) => up({ baseTests: { ...d.baseTests, [tree]: Number.isFinite(v) ? v : 0 } })} />
      ))}
    </>
  );
}

export function PhotoStep({ onPhoto, count }: { onPhoto: (pose: string, f: File) => void; count: number }) {
  return (
    <>
      <p className="sub">Front, side and back, same light and spot each time. Stored only on this device, never uploaded.</p>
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

export function ReadyStep({ onPhoto, count }: { onPhoto: (pose: string, f: File) => void; count: number }) {
  return (
    <>
      <HowStep />
      <div className="lbl" style={{ marginTop: 16, marginBottom: 8 }}>Episode 1 photos (optional)</div>
      <PhotoStep onPhoto={onPhoto} count={count} />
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
