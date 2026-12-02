export function ProgressBar({ value, label, color, height }: { value: number; label: string; color?: string; height?: number }) {
  const p = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="bar" style={height ? { height } : undefined} role="progressbar" aria-label={label} aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${p}%`, ...(color ? { background: color, boxShadow: 'none' } : {}) }} />
    </div>
  );
}

export function HpBar({ value, label }: { value: number; label: string }) {
  const p = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="hp" role="progressbar" aria-label={label} aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${p}%` }} />
    </div>
  );
}
