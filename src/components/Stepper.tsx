export function Stepper({ value, onChange, step = 1, min = 0, label, unit }: { value: number; onChange: (v: number) => void; step?: number; min?: number; label: string; unit?: string }) {
  return (
    <div className="repbox" role="group" aria-label={label}>
      <button type="button" className="stp" aria-label={`${label} minus ${step}`} onClick={() => onChange(Math.max(min, value - step))} disabled={value <= min}>−</button>
      <div className="v num" aria-live="polite">{value}{unit && <small style={{ fontSize: 12, opacity: 0.7 }}> {unit}</small>}</div>
      <button type="button" className="stp" aria-label={`${label} plus ${step}`} onClick={() => onChange(value + step)}>+</button>
    </div>
  );
}
