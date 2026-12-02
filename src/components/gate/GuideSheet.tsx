import { EXERCISES, findStep } from '@/data';
import { Sheet } from '../Sheet';
import { ExerciseFrames } from '../ExerciseFrames';

export function GuideSheet({ stepId, open, onClose, onTree }: { stepId: string; open: boolean; onClose: () => void; onTree?: () => void }) {
  const st = findStep(stepId);
  if (!st) return null;
  return (
    <Sheet open={open} onClose={onClose} title={`GUIDE · ${st.name.toUpperCase()}`}>
      <ExerciseFrames stepId={st.id} name={st.name} />
      <div className="guide">
        <p><b>Prescription:</b> {st.prescription}</p>
        <p><b>Setup:</b> {st.setup}</p>
        <p><b>Cues:</b></p>
        <ul style={{ margin: '4px 0 8px 18px' }}>{st.cues.map((c) => <li key={c}>{c}</li>)}</ul>
        <p><b>Common mistakes:</b> {st.mistakes.join(' · ')}</p>
        <p><b>Safety:</b> {st.safety}</p>
        {st.meralgiaCaution && <p className="c-gold"><b>Thigh-nerve caution:</b> deep hip flexion under load. Stop if tingling rises.</p>}
        <p className="c-teal" style={{ marginTop: 8 }}>Pain must stay at 2/10 or lower. {EXERCISES.universalCues[0]}</p>
      </div>
      {onTree && <button type="button" className="btn full" style={{ marginTop: 12 }} onClick={onTree}>View skill tree</button>}
    </Sheet>
  );
}
