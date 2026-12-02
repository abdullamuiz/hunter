export function PortalRing({ pct, big, small, violet = false, label }: { pct: number; big: string; small: string; violet?: boolean; label: string }) {
  const p = Math.round(Math.max(0, Math.min(1, pct)) * 100);
  return (
    <div className={`ring ${violet ? 'v' : ''}`} style={{ ['--p' as string]: p }} role="progressbar" aria-label={label} aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
      <div>
        <div className="pct num">{big}</div>
        <div className="cd num">{small}</div>
      </div>
    </div>
  );
}
