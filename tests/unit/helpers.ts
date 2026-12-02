import { HunterDB, setDatabase } from '@/db/schema';
import { setClock, setRng } from '@/lib/clock';
import { mulberry32 } from '@/engine/loot';
import { useHunter } from '@/store/useHunter';
import type { OnboardingData } from '@/store/actions/profile';

export const mv = (iso: string) => Date.parse(iso + '+05:00');

let n = 0;
export const clock = { t: mv('2026-12-05T09:00:00') };

/** Fresh database + store at a given Maldives time. */
export async function freshStore(iso = '2026-12-05T09:00:00') {
  clock.t = mv(iso);
  setClock(() => clock.t);
  setRng(mulberry32(1234));
  setDatabase(new HunterDB(`test-${Date.now()}-${n++}`));
  useHunter.setState({ overlays: [], toasts: [] });
  await useHunter.getState().init();
  return useHunter;
}

export function setTime(iso: string) {
  clock.t = mv(iso);
}

export const advance = (ms: number) => {
  clock.t += ms;
};

export const onboarding: OnboardingData = {
  hunterName: 'Muiz', heightCm: 160, startWeightKg: 86, startWaistCm: 102.7, goalWeightKg: 58, goalType: 'lose', activityFactor: 1.4,
  age: 35, sex: 'male', healthFlags: { gout: true, knee: true, nerve: true, other: '' }, why: 'For my son', badEnding: 'Back at 90 kg',
  frame: 'H', equipment: ['chair', 'table'], baseTests: { push: 10, pull: 6, squat: 12, hinge: 15, core: 20 },
};

export async function fillDailyQuest() {
  const s = useHunter.getState();
  await s.addCounter('push', 30);
  await s.addCounter('core', 180);
  await s.addCounter('legs', 40);
  await s.addCounter('walk', 3);
}

/** Poll a store condition with real setTimeout (safe when setInterval is faked). */
export async function until(fn: () => boolean, ms = 3000) {
  const end = Date.now() + ms;
  while (!fn()) {
    if (Date.now() > end) throw new Error('until(): condition not met in time');
    await new Promise((r) => setTimeout(r, 15));
  }
}
