import { CommitPicker } from '@/components/settings/CommitPicker';
import type { StepProps } from './steps';
import { FieldLabel } from './fields';

/** How many days a week the hunter commits to the Daily Quest. Changeable any time in Settings. */
export function CommitStep({ d, up }: StepProps) {
  return (
    <>
      <p className="sub" style={{ marginBottom: 4 }}>
        Pick an honest number. The quest only counts on the days you choose; the others are rest days with no penalty.
        A miss on a quest day opens the Penalty Zone (a 15-minute walk). With 5 or more days you also get escape shields.
      </p>
      <div className="fld q"><FieldLabel as="span" label="How many days a week will you do the Daily Quest?" /></div>
      <CommitPicker value={d.questDays ?? []} onChange={(v) => up({ questDays: v })} />
      {!d.questDays && <p className="note" style={{ textAlign: 'left', marginTop: 8 }}>Tap 3, 5, 6 or 7 days to continue. You can change it later in Settings.</p>}
    </>
  );
}
