import type { ReactNode } from 'react';
import { FieldLabel } from '@/screens/onboarding/fields';

export interface Opt<T extends string | number> { value: T; label: string; desc?: string; art?: ReactNode }

/** One survey question: single choice (radio cards). `grid` lays short options out in two columns. */
export function Pick<T extends string | number>({ q, help, opts, value, onChange, grid }: { q: string; help?: ReactNode; opts: Opt<T>[]; value: T | undefined; onChange: (v: T) => void; grid?: boolean }) {
  return (
    <div className="fld q">
      <FieldLabel as="span" label={q} help={help} />
      <div className={`opt-cards${grid ? ' two' : ''}${opts.some((o) => o.art) ? ' art' : ''}`} role="radiogroup" aria-label={q}>
        {opts.map((o) => (
          <button key={String(o.value)} type="button" role="radio" aria-checked={value === o.value} className={`opt-card${value === o.value ? ' on' : ''}`} onClick={() => onChange(o.value)}>
            {o.art && <span className="oc-art" aria-hidden="true">{o.art}</span>}
            <span className="oc-t">{o.label}</span>
            {o.desc && <span className="oc-d">{o.desc}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Choose all that apply. "None" (value 'none') clears the rest. */
export function Multi<T extends string>({ q, help, opts, value, onChange, none = true }: { q: string; help?: ReactNode; opts: Opt<T>[]; value: T[]; onChange: (v: T[]) => void; none?: boolean }) {
  const toggle = (v: T) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div className="fld q">
      <FieldLabel as="span" label={q} help={help} />
      <p className="note" style={{ margin: '0 0 6px' }}>Choose all that apply.</p>
      <div className="opt-cards two" role="group" aria-label={q}>
        {opts.map((o) => (
          <button key={o.value} type="button" aria-pressed={value.includes(o.value)} className={`opt-card${value.includes(o.value) ? ' on' : ''}`} onClick={() => toggle(o.value)}>
            <span className="oc-t">{o.label}<span aria-hidden="true" className="oc-box">{value.includes(o.value) ? '✓' : ''}</span></span>
            {o.desc && <span className="oc-d">{o.desc}</span>}
          </button>
        ))}
        {none && (
          <button type="button" aria-pressed={value.length === 0} className={`opt-card${value.length === 0 ? ' on' : ''}`} onClick={() => onChange([])}>
            <span className="oc-t">None of these<span aria-hidden="true" className="oc-box">{value.length === 0 ? '✓' : ''}</span></span>
          </button>
        )}
      </div>
    </div>
  );
}
