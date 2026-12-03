import { useState } from 'react';
import { useHunter } from '@/store/useHunter';
import { baselineComplete } from '@/engine/profileCheck';
import type { OnboardingData } from '@/store/actions/profile';
import { ProfileStep } from '@/screens/onboarding/ProfileStep';
import { SystemWindow } from './SystemWindow';
import { Button } from './Button';

const n = (v: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : NaN);

/** Shown when a finished onboarding is missing the starting numbers (an older build could lose them on a reload).
 *  The hunter fills them in once; nothing else about their progress changes. */
export function ProfileRepair() {
  const profile = useHunter((s) => s.profile);
  const updateProfile = useHunter((s) => s.updateProfile);
  const toast = useHunter((s) => s.toast);
  const [d, setD] = useState(() => ({
    ...profile, heightCm: n(profile.heightCm), startWeightKg: n(profile.startWeightKg), goalWeightKg: n(profile.goalWeightKg),
    startWaistCm: n(profile.startWaistCm), age: n(profile.age),
  }) as unknown as OnboardingData);
  if (!profile.onboardingDone || baselineComplete(profile)) return null;
  const ready = baselineComplete(d);
  const save = async () => {
    await updateProfile({ heightCm: d.heightCm, startWeightKg: d.startWeightKg, goalWeightKg: d.goalWeightKg, startWaistCm: d.startWaistCm, age: d.age,
      startNeckCm: d.startNeckCm, startHipCm: d.startHipCm, goalType: d.goalType, activityFactor: d.activityFactor });
    toast('Profile complete', 'teal');
  };
  return (
    <SystemWindow header="FINISH YOUR PROFILE" subtitle="Your starting numbers are missing">
      <p className="sub center">The System needs your height, weight, waist, age and goal to draw your figure and set your rank targets. Enter them once; your progress stays as it is.</p>
      <ProfileStep d={d} up={(p) => setD((x) => ({ ...x, ...p }))} />
      <Button variant="primary" full style={{ marginTop: 16 }} disabled={!ready} onClick={() => void save()}>Save my numbers</Button>
    </SystemWindow>
  );
}
