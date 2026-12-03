import { Check, Info } from '@/components/icons';

interface Props {
  label: string; value: number; target: number; unit: string; steps: [number, number];
  onAdd: (delta: number) => void; selected?: boolean; altNote?: string; disabled?: boolean;
  /** Opens the how-to (Form Coach) for this move. */
  onHelp?: () => void;
}

const fmt = (v: number, unit: string) => (unit === 'km' ? v.toFixed(1) : String(v));
const stepLabel = (n: number, unit: string) => `+${n}${unit === 'sec' ? 's' : unit === 'km' ? '' : ''}`;

/** One Daily Quest row: rounded checkbox, name, [x/y] mono, thin progress line, +small/+big. */
export function QuestRow({ label, value, target, unit, steps, onAdd, selected, altNote, disabled, onHelp }: Props) {
  const done = value >= target;
  const pct = Math.min(1, target ? value / target : 1);
  return (
    <div className={`counter ${done ? 'done' : ''} ${selected && !done ? 'sel' : ''}`}>
      <span className="cbx" aria-hidden="true">{done && <Check size={14} />}</span>
      <div className="c-l">
        <span className="c-n">{label}{onHelp && <button type="button" className="help-btn inline" aria-label={`How to do ${label}`} onClick={onHelp}><Info size={17} /></button>}</span>
        <span className="c-v num" aria-label={`${label}: ${fmt(value, unit)} of ${target} ${unit}${done ? ', complete' : ''}`}>[{fmt(value, unit)}/{target}{unit === 'km' ? ' km' : unit === 'sec' ? 's' : unit === 'min' ? ' min' : ''}]</span>
        {altNote && <span className="c-alt">↺ {altNote}</span>}
        <div className="mini"><i style={{ width: `${pct * 100}%` }} /></div>
      </div>
      {steps.map((n) => (
        <button key={n} type="button" className="stp num" disabled={disabled} aria-label={`Add ${n} ${unit} to ${label}`} onClick={() => onAdd(n)}>
          {stepLabel(n, unit)}
        </button>
      ))}
    </div>
  );
}
