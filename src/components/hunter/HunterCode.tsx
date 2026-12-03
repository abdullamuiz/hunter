/** A decorative, scannable-looking 9×9 code made from the hunter's own name. Not a real QR code: it holds no data. */
export function HunterCode({ seed, size = 46 }: { seed: string; size?: number }) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const cells: [number, number][] = [];
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 9; x++) {
      const finder = (x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5);
      if (finder) continue;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      if ((h >>> 28) & 1) cells.push([x, y]);
    }
  }
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}><rect x={x} y={y} width={3} height={3} fill="none" stroke="currentColor" strokeWidth={0.6} /><rect x={x + 1} y={y + 1} width={1} height={1} /></g>
  );
  return (
    <svg className="lic2-code" viewBox="-0.5 -0.5 10 10" width={size} height={size} fill="currentColor" aria-hidden="true">
      {finder(0.3, 0.3)}{finder(5.7, 0.3)}{finder(0.3, 5.7)}
      {cells.map(([x, y]) => <rect key={`${x}.${y}`} x={x} y={y} width={0.9} height={0.9} />)}
    </svg>
  );
}
