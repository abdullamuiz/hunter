// Dev-only gallery of every Form Coach animation (good form + faults): /dev/form
import { GUIDES, type FormPattern, type FormProp } from '@/engine/form';
import { MoveFigure } from '@/components/form/MoveFigure';
import { faultMotions, goodMotion } from '@/components/form/poses';

const EXTRA: [FormPattern, FormProp, string][] = [['pushup', 'table', 'Incline'], ['pushup', 'wall', 'Wall'], ['pushup', 'feetUp', 'Decline'], ['squat', 'chair', 'Sit-to-stand'], ['hang', 'bar', 'Dead hang']];

export default function DevForm() {
  const rows: [FormPattern, FormProp, string][] = [...(Object.keys(GUIDES) as FormPattern[]).map((p): [FormPattern, FormProp, string] => [p, p === 'hang' ? 'bar' : p === 'row' ? 'table' : p === 'press' ? 'bench' : 'none', p]), ...EXTRA];
  return (
    <main style={{ padding: 12, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, background: '#050c1a' }}>
      {rows.map(([p, prop, name]) => {
        const f = faultMotions(p, prop, name);
        return [
          <div key={name} className="dev-cell" data-k={name}><div className="mono" style={{ fontSize: 10 }}>{name}</div><MoveFigure motion={goodMotion(p, prop, name)} pattern={p} prop={prop} label={name} maxHeight={120} /></div>,
          ...Object.entries(f).map(([k, mo]) => <div key={name + k} className="dev-cell"><div className="mono c-red" style={{ fontSize: 10 }}>{name} · {k}</div><MoveFigure motion={mo} pattern={p} prop={prop} label={k} fault maxHeight={120} /></div>),
        ];
      })}
    </main>
  );
}
