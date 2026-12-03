import { PpCheckForm, emptyCheck } from '@/components/postpartum/PpCheckForm';
import { minWeeks, weeksSince } from '@/engine/postpartum';
import { useHunter } from '@/store/useHunter';
import type { StepProps } from '../steps';

export const ppCapacity = (d: StepProps['d'], today: string) => !!d.postpartum && d.postpartum.cleared && weeksSince(d.postpartum, today) >= minWeeks(d.postpartum.delivery);

/** Onboarding: the postpartum baseline replaces the 20-minute circuit. */
export function PpCheckStep({ d, up }: StepProps) {
  const today = useHunter((s) => s.today.date);
  if (!d.postpartum) return null;
  const pp = d.postpartum;
  return (
    <>
      <p className="sub center">Instead of the 20-minute circuit, a few gentle checks show where to start. Nothing here is a race.</p>
      <PpCheckForm value={pp.check ?? emptyCheck()} onChange={(c) => up({ postpartum: { ...pp, check: c } })} capacity={ppCapacity(d, today)} />
    </>
  );
}
