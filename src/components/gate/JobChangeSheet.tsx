import { useState } from 'react';
import { BASE_TESTS } from '@/engine/program';
import { useHunter } from '@/store/useHunter';
import { Sheet } from '../Sheet';
import { Button } from '../Button';
import { NumField } from '@/screens/onboarding/fields';

export function JobChangeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const prev = useHunter((s) => s.kv.baseTests);
  const submit = useHunter((s) => s.submitJobChange);
  const [r, setR] = useState<Record<string, number>>({ ...prev });
  return (
    <Sheet open={open} onClose={onClose} title="KANDU TRIAL · JOB CHANGE">
      <p className="sub">Re-test your base stats. Improve at least 3 of 5 to unlock the next phase. Miss → repeat the last 2 weeks, no penalty.</p>
      {Object.entries(BASE_TESTS).map(([k, t]) => (
        <NumField key={k} label={`${t.label} · last ${prev[k] ?? 0}`} step={1} min={0} value={r[k] ?? 0} onChange={(v) => setR({ ...r, [k]: Number.isFinite(v) ? v : 0 })} />
      ))}
      <Button variant="gold" full style={{ marginTop: 14 }} onClick={() => void submit(r).then(onClose)}>Submit trial</Button>
    </Sheet>
  );
}
