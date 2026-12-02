export function Toggle({ checked, onChange, label, detail }: { checked: boolean; onChange: (v: boolean) => void; label: string; detail?: string }) {
  return (
    <button type="button" className="toggle" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      <span className="it-t">
        <span className="it-n" style={{ display: 'block' }}>{label}</span>
        {detail && <span className="it-d" style={{ display: 'block' }}>{detail}</span>}
      </span>
      <span className="switch" aria-checked={checked} aria-hidden="true" />
    </button>
  );
}
