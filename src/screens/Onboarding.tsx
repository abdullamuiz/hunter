import { useEffect, useRef, useState } from 'react';
import { useCloud } from '@/cloud/state';
import { SystemWindow } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { useHunter } from '@/store/useHunter';
import type { OnboardingData } from '@/store/actions/profile';
import { HealthStep, ReadyStep, Registration, SetupStep, WhyStep } from './onboarding/steps';
import { BaselineModeStep, BaselineStep, QuestSetupStep } from './onboarding/AssessmentStep';
import { routineReady } from '@/engine/gymQuest';
import { HunterPick } from './onboarding/HunterPick';
import { ProfileStep } from './onboarding/ProfileStep';
import { FormStep } from './onboarding/FormStep';
import { startGoogleSignIn } from '@/cloud/authEntry';

const TITLES = ['SYSTEM ALERT', 'CHOOSE YOUR HUNTER', 'PROFILE', 'HEALTH CHECK', 'YOUR FORM', 'YOUR WHY', 'SETUP', 'HUNTER ASSESSMENT', 'BASELINE CIRCUIT', 'YOUR DAILY QUEST', 'QUEST SYSTEM ACTIVATED'];
const SUBS = ['You have been chosen', 'Male or female', 'Your starting numbers', 'Private', 'The System has found you', 'Why and the Bad Ending', 'Frame and equipment', 'Home or gym', '20 minutes, as many rounds as you can', 'Home or gym routine', 'How it works'];

const STEP_KEY = 'hp-onboarding-step';

export function OnboardingScreen() {
  const profile = useHunter((s) => s.profile);
  const baseTests = useHunter((s) => s.kv.baseTests);
  const complete = useHunter((s) => s.completeOnboarding);
  const addPhoto = useHunter((s) => s.addPhoto);
  // The step survives a page reload (e.g. returning from Google sign-in), so onboarding never restarts.
  const [step, setStepRaw] = useState(() => Math.min(TITLES.length - 1, Number(sessionStorage.getItem(STEP_KEY) ?? 0) || 0));
  const setStep = (n: number | ((s: number) => number)) =>
    setStepRaw((cur) => {
      const v = typeof n === 'function' ? n(cur) : n;
      sessionStorage.setItem(STEP_KEY, String(v));
      return v;
    });
  const signedIn = useCloud((c) => !!c.user);
  // Just signed in on the registration step (popup or redirect) → move on. Only on the change, so Back still works.
  const wasSignedIn = useRef(signedIn);
  useEffect(() => {
    if (signedIn && !wasSignedIn.current && step === 0) setStep(1);
    wasSignedIn.current = signedIn;
  }, [signedIn, step]);
  const [photos, setPhotos] = useState(0);
  // A new hunter starts with empty fields (0 in the blank profile shows as empty); a re-run starts from their own numbers.
  const n = (v: number) => (v > 0 ? v : NaN);
  const [d, setD] = useState<OnboardingData>(() => ({
    hunterName: profile.hunterName, heightCm: n(profile.heightCm), startWeightKg: n(profile.startWeightKg), startWaistCm: n(profile.startWaistCm),
    goalWeightKg: n(profile.goalWeightKg), goalType: profile.goalType, activityFactor: profile.activityFactor, age: n(profile.age), sex: profile.sex,
    healthFlags: { ...profile.healthFlags }, why: profile.why, badEnding: profile.badEnding, frame: profile.frame, equipment: [...profile.equipment], training: profile.training,
    baseTests: { push: 0, pull: 0, squat: 0, hinge: 0, core: 0, ...baseTests },
  }));
  const up = (p: Partial<OnboardingData>) => setD((x) => ({ ...x, ...p }));
  const next = () => setStep((s) => Math.min(TITLES.length - 1, s + 1));
  const valid = (step !== 7 || !!d.baseline) && (step !== 9 || d.training?.mode !== 'gym' || routineReady(d.training.routine)) && (step !== 2 || (d.heightCm >= 120 && d.heightCm <= 230 && d.startWeightKg >= 30 && d.startWeightKg <= 300 && d.goalWeightKg >= 30 && d.goalWeightKg <= 300 && d.startWaistCm >= 40 && d.startWaistCm <= 250 && d.age >= 13 && d.age <= 100));
  const last = step === TITLES.length - 1;

  let body;
  switch (step) {
    case 0: body = <Registration d={d} up={up} onGuest={next} onGoogle={() => void startGoogleSignIn().then((ok) => ok && setStep(1))} />; break;
    case 1: body = <HunterPick d={d} up={up} />; break;
    case 2: body = <ProfileStep d={d} up={up} />; break;
    case 3: body = <HealthStep d={d} up={up} />; break;
    case 4: body = <FormStep d={d} up={up} />; break;
    case 5: body = <WhyStep d={d} up={up} />; break;
    case 6: body = <SetupStep d={d} up={up} />; break;
    case 7: body = <BaselineModeStep d={d} up={up} />; break;
    case 8: body = <BaselineStep d={d} up={up} />; break;
    case 9: body = <QuestSetupStep d={d} up={up} />; break;
    default: body = <ReadyStep count={photos} onPhoto={(pose, f) => void addPhoto(pose, f).then(() => setPhotos((n) => n + 1))} />;
  }

  return (
    <main className="app-main" style={{ paddingTop: 24 }}>
      <div className="wrap">
        <p className="lbl" aria-live="polite">Awakening · {step + 1} / {TITLES.length}</p>
        <SystemWindow header={TITLES[step]} subtitle={SUBS[step]}>
          {body}
          {step !== 0 && (
            <div className="row" style={{ marginTop: 16 }}>
              <Button style={{ flex: 1 }} onClick={() => setStep(step - 1)}>Back</Button>
              {last ? (
                <Button variant="gold" style={{ flex: 2 }} onClick={() => { sessionStorage.removeItem(STEP_KEY); void complete({ ...d, hunterName: d.hunterName.trim() || 'Hunter' }); }}>Enter the System</Button>
              ) : (
                <Button variant="primary" style={{ flex: 2 }} disabled={!valid} onClick={next}>Continue</Button>
              )}
            </div>
          )}
        </SystemWindow>
      </div>
    </main>
  );
}
