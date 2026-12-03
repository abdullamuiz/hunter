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
import { clearDraft, loadDraft, saveDraft } from '@/lib/onboardingDraft';

const ORDER = Object.keys(STEPS) as StepId[];

export function OnboardingScreen() {
  const profile = useHunter((s) => s.profile);
  const baseTests = useHunter((s) => s.kv.baseTests);
  const today = useHunter((s) => s.today.date);
  const complete = useHunter((s) => s.completeOnboarding);
  const addPhoto = useHunter((s) => s.addPhoto);
  const [photos, setPhotos] = useState(0);
  // A new hunter starts with empty fields (0 in the blank profile shows as empty); a re-run starts from their own numbers.
  const n = (v: number) => (v > 0 ? v : NaN);
  // A half-finished onboarding (saved on this device) picks up where the hunter left off.
  const [draft] = useState(() => loadDraft<StepId>());
  const [d, setD] = useState<OnboardingData>(() => draft?.d ?? ({
    hunterName: profile.hunterName, heightCm: n(profile.heightCm), startWeightKg: n(profile.startWeightKg), startWaistCm: n(profile.startWaistCm),
    goalWeightKg: n(profile.goalWeightKg), goalType: profile.goalType, activityFactor: profile.activityFactor, age: n(profile.age), sex: profile.sex,
    healthFlags: { ...profile.healthFlags }, why: profile.why, badEnding: profile.badEnding, frame: profile.frame, equipment: [...profile.equipment], training: profile.training,
    baseTests: { push: 0, pull: 0, squat: 0, hinge: 0, core: 0, ...baseTests },
    survey: profile.survey ?? emptySurvey(), postpartum: profile.postpartum,
  }));
  const up = (p: Partial<OnboardingData>) => setD((x) => ({ ...x, ...p }));
  const steps = stepList(d);
  // Step and answers are saved on every change, so leaving the app (or a sign-in redirect) never restarts onboarding.
  const [id, setId] = useState<StepId>(() => (draft?.step && draft.step in STEPS ? draft.step : 'register'));
  useEffect(() => { saveDraft(id, d); }, [id, d]);
  // A step that no longer applies (e.g. Life stage after switching to male) falls to the next one that does.
  const at = steps.includes(id) ? steps.indexOf(id) : Math.max(0, steps.findIndex((x) => ORDER.indexOf(x) > ORDER.indexOf(id)));
  // Never past a page whose answers are missing (e.g. an older build lost them on a reload, then resumed further on):
  // go back to the first such page, so a profile is never saved without height, weight and waist.
  const ppMonths = d.postpartum ? monthsSince(d.postpartum, today) : NaN;
  const gap = steps.slice(0, at).findIndex((x) => !stepValid(x, d, today, ppMonths));
  const idx = gap >= 0 ? gap : at;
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
  const valid = stepValid(step, d, today, ppMonths);
  const allValid = steps.every((x) => stepValid(x, d, today, ppMonths));
  const finish = () => {
    if (!allValid) return;
    clearDraft();
    const pp = d.postpartum && d.survey?.lifeStage === 'postpartum' ? applyCheck(d.postpartum, d.postpartum.check ?? emptyCheck(), today) : d.postpartum;
    void complete({ ...d, postpartum: pp, hunterName: d.hunterName.trim() || 'Hunter' });
  };
  const meta = STEPS[step];
  // A new page starts at the top, with focus on its title, so the hunter can start filling it in straight away.
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    window.scrollTo({ top: 0, behavior: 'auto' });
    top.current?.focus({ preventScroll: true });
  }, [step]);

  return (
    <main className="app-main" style={{ paddingTop: 24 }}>
      <div className="wrap">
        <div ref={top} tabIndex={-1} className="onb-top">
          <p className="lbl" aria-live="polite">Awakening · {idx + 1} / {steps.length}</p>
          <div className="onb-prog" aria-hidden="true"><span style={{ width: `${((idx + 1) / steps.length) * 100}%` }} /></div>
        </div>
        <SystemWindow header={meta.title} subtitle={meta.sub}>
          {stepBody(step, { d, up }, {
            onGuest: next, onGoogle: () => void startGoogleSignIn().then((ok) => ok && setId('sex')),
            photos, onPhoto: (pose, f) => void addPhoto(pose, f).then(() => setPhotos((x) => x + 1)),
          })}
          {step !== 'register' && (
            <div className="row" style={{ marginTop: 16 }}>
              <Button style={{ flex: 1 }} onClick={back}>Back</Button>
              {last ? (
                <Button variant="gold" style={{ flex: 2 }} disabled={!allValid} onClick={finish}>Enter the System</Button>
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
