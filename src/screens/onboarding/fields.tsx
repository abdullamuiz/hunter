import type { InputHTMLAttributes } from 'react';

export function NumField({ label, value, onChange, step = 0.1, unit, ...rest }: { label: string; value: number; onChange: (v: number) => void; step?: number; unit?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const id = `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className="fld">
      <label htmlFor={id}>{label}{unit ? ` (${unit})` : ''}</label>
      <input id={id} className="inp num" type="number" inputMode="decimal" step={step} value={Number.isFinite(value) ? value : ''} onChange={(e) => onChange(parseFloat(e.target.value))} {...rest} />
    </div>
  );
}

export function TextField({ label, value, onChange, area, placeholder }: { label: string; value: string; onChange: (v: string) => void; area?: boolean; placeholder?: string }) {
  const id = `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div className="fld">
      <label htmlFor={id}>{label}</label>
      {area ? (
        <textarea id={id} className="inp" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} className="inp" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}
