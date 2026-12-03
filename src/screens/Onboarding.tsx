import { useEffect, useState } from 'react';
import { useCloud } from '@/cloud/state';
import { SystemWindow } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { useHunter } from '@/store/useHunter';
import type { OnboardingData } from '@/store/actions/profile';
import { Alert, EquipmentStep, FrameStep, HealthStep, HowStep, PhotoStep, ProfileStep, Registration, TestStep, WhyStep } from './onboarding/steps';
import { FormStep } from './onboarding/FormStep';
import { validUsername } from '@/lib/avatar';
import { startGoogleSignIn } from '@/cloud/authEntry';

const TITLES = [
  'SYSTEM ALERT', 'HUNTER REGISTRATION', 'PROFILE', 'YOUR FORM', 'HEALTH FLAGS', 'YOUR WHY', 'FRAME CHECK', 'EQUIPMENT', 'BASE STATS TEST', 'EPISODE 1', 'QUEST SYSTEM ACTIVATED',
];
const SUBS = ['You have been chosen', 'Register your hunter', 'Your starting numbers', 'The System has found you', 'Private', 'Why and the Bad Ending', 'Collarbones vs hip bones', 'What do you have?', 'Find your starting steps', 'Photos (optional)', 'How it works'];

const STEP_KEY = 'hp-onboarding-step';

export function OnboardingScreen() {
  const profile = useHunter((s) => s.profile);
  const baseTests = useHunter((s) => s.kv.baseTests);
  const complete = useHunter((s) => s.completeOnboarding);
  const addPhoto = useHunter((s) => s.addPhoto);
  // The step survives a page reload (e.g. returning from Google sign-in), so onboarding never restarts.
  const [step, setStepRaw] = useState(() => Number(sessionStorage.getItem(STEP_KEY) ?? 0) || 0);
  const setStep = (n: number | ((s: number) => number)) =>
    setStepRaw((cur) => {
      const v = typeof n === 'function' ? n(cur) : n;
      sessionStorage.setItem(STEP_KEY, String(v));
      return v;
    });
  const signedIn = useCloud((c) => !!c.user);
  // Signed in while on the registration step (popup or redirect) → move on.
  useEffect(() => {
    if (signedIn && step <= 1) setStep(2);
  }, [signedIn, step]);
  const [photos, setPhotos] = useState(0);
  const [d, setD] = useState<OnboardingData>(() => ({
    hunterName: profile.hunterName, heightCm: profile.heightCm, startWeightKg: profile.startWeightKg, startWaistCm: profile.startWaistCm,
    goalWeightKg: profile.goalWeightKg, goalType: profile.goalType, activityFactor: profile.activityFactor, age: profile.age, sex: profile.sex,
    healthFlags: { ...profile.healthFlags }, why: profile.why, badEnding: profile.badEnding, frame: profile.frame, equipment: [...profile.equipment],
    baseTests: { push: 0, pull: 0, squat: 0, hinge: 0, core: 0, ...baseTests },
  }));
  const up = (p: Partial<OnboardingData>) => setD((x) => ({ ...x, ...p }));
  const next = () => setStep((s) => Math.min(TITLES.length - 1, s + 1));
  const valid = (step !== 1 || !d.username || validUsername(d.username)) && (step !== 2 || (d.heightCm > 100 && d.startWeightKg > 30 && d.goalWeightKg > 30 && d.startWaistCm > 40 && d.age > 0));
  const last = step === TITLES.length - 1;

  let body;
  switch (step) {
    case 0: body = <Alert />; break;
    case 1: body = <Registration d={d} up={up} onGuest={next} onGoogle={() => void startGoogleSignIn().then((ok) => ok && setStep(2))} />; break;
    case 2: body = <ProfileStep d={d} up={up} />; break;
    case 3: body = <FormStep d={d} up={up} />; break;
    case 4: body = <HealthStep d={d} up={up} />; break;
    case 5: body = <WhyStep d={d} up={up} />; break;
    case 6: body = <FrameStep d={d} up={up} />; break;
    case 7: body = <EquipmentStep d={d} up={up} />; break;
    case 8: body = <TestStep d={d} up={up} />; break;
    case 9: body = <PhotoStep count={photos} onPhoto={(pose, f) => void addPhoto(pose, f).then(() => setPhotos((n) => n + 1))} />; break;
    default: body = <HowStep />;
  }

  return (
    <main className="app-main" style={{ paddingTop: 24 }}>
      <div className="wrap">
        <p className="lbl" aria-live="polite">Awakening · {step + 1} / {TITLES.length}</p>
        <SystemWindow header={TITLES[step]} subtitle={SUBS[step]}>
          {body}
          {step !== 1 && (
            <div className="row" style={{ marginTop: 16 }}>
              {step > 0 && <Button style={{ flex: 1 }} onClick={() => setStep(step - 1)}>Back</Button>}
              {last ? (
                <Button variant="gold" style={{ flex: 2 }} onClick={() => { sessionStorage.removeItem(STEP_KEY); void complete({ ...d, hunterName: d.hunterName.trim() || 'Hunter' }); }}>Enter the System</Button>
              ) : (
                <Button variant="primary" style={{ flex: 2 }} disabled={!valid} onClick={next}>Continue</Button>
              )}
            </div>
          )}
          {step === 1 && <Button variant="ghost" full style={{ marginTop: 8 }} onClick={() => setStep(0)}>Back</Button>}
        </SystemWindow>
      </div>
    </main>
  );
}
