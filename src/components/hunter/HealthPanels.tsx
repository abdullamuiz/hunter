import { useHunter } from '@/store/useHunter';
import { findStep } from '@/data';
import { guardrails } from '@/store/selectors';
import { DISCLAIMER } from '@/engine/guardrails';
import { begin } from '@/store/work';
import { SystemWindow, SysLines } from '../SystemWindow';

export function PRBoard() {
  const prs = useHunter((s) => s.game.prs);
  const rows = Object.entries(prs).filter(([k]) => k !== 'continuous_run');
  return (
    <SystemWindow tab="PR BOARD" tabTone="g">
      {rows.length === 0 && <p className="sub">Clear a gate to set your first personal records.</p>}
      {rows.map(([id, pr]) => (
        <div key={id} className="req" style={{ padding: '6px 0', fontSize: 14 }}>
          <span>{findStep(id)?.name ?? id}</span>
          <span className="mono c-gold">{pr.reps ? `${pr.reps} reps` : ''}{pr.reps && pr.seconds ? ' · ' : ''}{pr.seconds ? `${pr.seconds}s` : ''} · {pr.date.slice(5)}</span>
        </div>
      ))}
    </SystemWindow>
  );
}

export function GuardrailPanel() {
  const s = useHunter();
  const g = guardrails(s.snapshot());
  return (
    <SystemWindow tab="GUARDRAILS" tabTone="r">
      <SysLines lines={g.length ? g.map((x) => ({ tag: x.id, text: x.message + (x.action ? ` → ${x.action}` : ''), level: x.level })) : [{ tag: 'GUARD', text: 'No guardrails active. Pain must stay ≤ 2/10 during any exercise.' }]} />
      <p className="note" style={{ textAlign: 'left' }}>{DISCLAIMER}</p>
    </SystemWindow>
  );
}

const BLOOD = [
  { id: 'uric_acid', label: 'Uric acid (gout)' }, { id: 'hba1c', label: 'HbA1c / fasting glucose' }, { id: 'lipids', label: 'Lipid panel' },
  { id: 'kidney', label: 'Kidney function (creatinine, eGFR)' }, { id: 'liver', label: 'Liver enzymes' }, { id: 'vit_d', label: 'Vitamin D' }, { id: 'b12', label: 'Vitamin B12' },
];

export function BloodWork() {
  const s = useHunter();
  const done = s.kv.blood ?? {};
  const toggle = async (id: string) => {
    const next = { ...done };
    if (next[id]) delete next[id];
    else next[id] = s.today.date;
    const w = begin(s);
    w.kv = { ...s.kv, blood: next };
    await s.commit(w);
  };
  return (
    <SystemWindow tab="BLOOD WORK · ASK YOUR DOCTOR" tight>
      {BLOOD.map((b) => (
        <button key={b.id} type="button" className={`item ${done[b.id] ? 'on' : ''}`} role="checkbox" aria-checked={!!done[b.id]} onClick={() => void toggle(b.id)}>
          <span className="ck" aria-hidden="true" />
          <span className="it-t"><span className="it-n" style={{ display: 'block' }}>{b.label}</span>{done[b.id] && <span className="it-d">checked {done[b.id]}</span>}</span>
        </button>
      ))}
    </SystemWindow>
  );
}
