import { useEffect, useRef, useState } from 'react';
import { useCloud } from '@/cloud/state';
import { SystemWindow } from '@/components/SystemWindow';
import { Button } from '@/components/Button';
import { useHunter } from '@/store/useHunter';
import type { OnboardingData } from '@/store/actions/profile';
import { startGoogleSignIn } from '@/cloud/authEntry';
import { applyCheck, monthsSince } from '@/engine/postpartum';
import { ACTIVITY_FACTOR, emptySurvey, flagsFromSurvey, lifestyle, whyDraft } from '@/engine/survey';
import { emptyCheck } from '@/components/postpartum/PpCheckForm';
import { STEPS, stepBody, stepList, stepValid, type StepId } from './onboarding/flow';

const ORDER = Object.keys(STEPS) as StepId[];

const STEP_KEY = 'hp-onboarding-step';

export function OnboardingScreen() {
  const profile = useHunter((s) => s.profile);
  const baseTests = useHunter((s) => s.kv.baseTests);
  const today = useHunter((s) => s.today.date);
  const complete = useHunter((s) => s.completeOnboarding);
  const addPhoto = useHunter((s) => s.addPhoto);
  const [photos, setPhotos] = useState(0);
  // A new hunter starts with empty fields (0 in the blank profile shows as empty); a re-run starts from their own numbers.
  const n = (v: number) => (v > 0 ? v : NaN);
  const [d, setD] = useState<OnboardingData>(() => ({
    hunterName: profile.hunterName, heightCm: n(profile.heightCm), startWeightKg: n(profile.startWeightKg), startWaistCm: n(profile.startWaistCm),
    goalWeightKg: n(profile.goalWeightKg), goalType: profile.goalType, activityFactor: profile.activityFactor, age: n(profile.age), sex: profile.sex,
    healthFlags: { ...profile.healthFlags }, why: profile.why, badEnding: profile.badEnding, frame: profile.frame, equipment: [...profile.equipment], training: profile.training,
    baseTests: { push: 0, pull: 0, squat: 0, hinge: 0, core: 0, ...baseTests },
    survey: profile.survey ?? emptySurvey(), postpartum: profile.postpartum,
  }));
  const up = (p: Partial<OnboardingData>) => setD((x) => ({ ...x, ...p }));
  const steps = stepList(d);
  // The step (by id) survives a page reload, e.g. returning from Google sign-in, so onboarding never restarts.
  const [id, setIdRaw] = useState<StepId>(() => (sessionStorage.getItem(STEP_KEY) as StepId | null) ?? 'register');
  const setId = (v: StepId) => { sessionStorage.setItem(STEP_KEY, v); setIdRaw(v); };
  // A step that no longer applies (e.g. Life stage after switching to male) falls to the next one that does.
  const idx = steps.includes(id) ? steps.indexOf(id) : Math.max(0, steps.findIndex((x) => ORDER.indexOf(x) > ORDER.indexOf(id)));
  const step = steps[idx];
  const signedIn = useCloud((c) => !!c.user);
  // Just signed in on the registration step (popup or redirect) → move on. Only on the change, so Back still works.
  const wasSignedIn = useRef(signedIn);
  useEffect(() => {
    if (signedIn && !wasSignedIn.current && step === 'register') setId('sex');
    wasSignedIn.current = signedIn;
  }, [signedIn, step]);

  /** Leaving a page can fill in later ones from the survey; the hunter can still change everything. */
  const leave = (from: StepId) => {
    const a = d.survey ?? emptySurvey();
    if (from === 'food' || from === 'lifeStage') {
      up({ activityFactor: ACTIVITY_FACTOR[lifestyle(a)], goalType: a.mainGoal === 'lose' ? 'lose' : 'recomp', healthFlags: flagsFromSurvey(a, d.healthFlags) });
      if (a.lifeStage !== 'none') up({ training: { mode: 'home' } });
    }
    if (from === 'wellness' && !d.why.trim()) up({ why: whyDraft(a) });
  };
  const next = () => { leave(step); setId(steps[Math.min(steps.length - 1, idx + 1)]); };
  const back = () => setId(steps[Math.max(0, idx - 1)]);
  const last = idx === steps.length - 1;
  const valid = stepValid(step, d, today, d.postpartum ? monthsSince(d.postpartum, today) : NaN);
  const finish = () => {
    sessionStorage.removeItem(STEP_KEY);
    const pp = d.postpartum && d.survey?.lifeStage === 'postpartum' ? applyCheck(d.postpartum, d.postpartum.check ?? emptyCheck(), today) : d.postpartum;
    void complete({ ...d, postpartum: pp, hunterName: d.hunterName.trim() || 'Hunter' });
  };
  const meta = STEPS[step];

  return (
    <main className="app-main" style={{ paddingTop: 24 }}>
      <div className="wrap">
        <p className="lbl" aria-live="polite">Awakening · {idx + 1} / {steps.length}</p>
        <SystemWindow header={meta.title} subtitle={meta.sub}>
          {stepBody(step, { d, up }, {
            onGuest: next, onGoogle: () => void startGoogleSignIn().then((ok) => ok && setId('sex')),
            photos, onPhoto: (pose, f) => void addPhoto(pose, f).then(() => setPhotos((x) => x + 1)),
          })}
          {step !== 'register' && (
            <div className="row" style={{ marginTop: 16 }}>
              <Button style={{ flex: 1 }} onClick={back}>Back</Button>
              {last ? (
                <Button variant="gold" style={{ flex: 2 }} onClick={finish}>Enter the System</Button>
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
