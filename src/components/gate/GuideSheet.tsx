import { findStep } from '@/data';
import { FormCoachSheet } from '../form/FormCoachSheet';

/** Gate guide: the Form Coach for the mission's step, with its prescription and a link to the skill tree. */
export function GuideSheet({ stepId, open, onClose, onTree }: { stepId: string; open: boolean; onClose: () => void; onTree?: () => void }) {
  const st = findStep(stepId);
  if (!st) return null;
  return (
    <FormCoachSheet open={open} onClose={onClose} name={st.name} stepId={st.id} note={`Prescription: ${st.prescription}.${st.meralgiaCaution ? ' Thigh-nerve caution: deep hip flexion under load; stop if tingling rises.' : ''}`}
      footer={onTree && <button type="button" className="btn full" style={{ marginTop: 12 }} onClick={onTree}>View skill tree</button>} />
  );
}
