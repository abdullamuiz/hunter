import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Info } from '@/components/icons';

/** Field label with an optional (i) button that expands a help panel underneath. */
export function FieldLabel({ htmlFor, label, help, as = 'label' }: { htmlFor?: string; label: string; help?: ReactNode; as?: 'label' | 'span' }) {
  const [open, setOpen] = useState(false);
  const pid = useId();
  const L = as;
  return (
    <>
      <div className="fl-row">
        <L {...(as === 'label' ? { htmlFor } : { className: 'fl' })}>{label}</L>
        {help && (
          <button type="button" className="info-btn" aria-expanded={open} aria-controls={pid} aria-label={`How to set ${label.toLowerCase()}`} onClick={() => setOpen(!open)}>
            <Info size={18} />
          </button>
        )}
      </div>
      {help && open && <div id={pid} className="help-panel" role="note">{help}</div>}
    </>
  );
}

export function NumField({ label, value, onChange, step = 0.1, unit, help, ...rest }: { label: string; value: number; onChange: (v: number) => void; step?: number; unit?: string; help?: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const id = `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className="fld">
      <FieldLabel htmlFor={id} label={`${label}${unit ? ` (${unit})` : ''}`} help={help} />
      <input id={id} className="inp num" type="number" inputMode="decimal" step={step} value={Number.isFinite(value) ? value : ''} onChange={(e) => onChange(parseFloat(e.target.value))} {...rest} />
    </div>
  );
}

export function TextField({ label, value, onChange, area, placeholder, help }: { label: string; value: string; onChange: (v: string) => void; area?: boolean; placeholder?: string; help?: ReactNode }) {
  const id = `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className="fld">
      <FieldLabel htmlFor={id} label={label} help={help} />
      {area ? (
        <textarea id={id} className="inp" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} className="inp" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}
