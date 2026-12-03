import { useEffect, useId, useMemo, useState } from 'react';
import type { FormPattern, FormProp } from '@/engine/form';
import { usePrefersReducedMotion } from '@/lib/hooks';
import { markPoint, motionBox, poseAt, propShapes, solve, type Motion, type P, type Skeleton } from './poses';
import { bodyParts } from './body';

const GOOD = 'var(--fig-line)';
const BAD = 'var(--red)';

/** Side-view mannequin doing a move (original art). `fault` draws it red with a marker on the problem spot. */
export function MoveFigure({ motion, pattern, prop, label, fault = false, maxHeight = 190 }: {
  motion: Motion; pattern: FormPattern; prop: FormProp; label: string; fault?: boolean; maxHeight?: number;
}) {
  const id = useId().replace(/:/g, '');
  const reduced = usePrefersReducedMotion();
  const [ms, setMs] = useState(motion.period / 2);
  useEffect(() => {
    if (reduced) { setMs(motion.mode === 'pingpong' ? motion.period / 2 : 0); return; }
    let raf = 0, last = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return; // ~30 fps
      last = now;
      setMs(Math.max(0, now - t0));
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [motion, reduced]);
  const box = useMemo(() => motionBox(motion, pattern, prop), [motion, pattern, prop]);
  const props = useMemo(() => propShapes(pattern, prop), [pattern, prop]);
  const sk = solve(poseAt(motion, ms));
  const hue = fault ? BAD : GOOD;
  const mk = fault && motion.mark ? markPoint(sk, motion.mark) : null;
  return (
    <svg viewBox={box.join(' ')} className="move-fig" style={{ maxHeight }} role="img" aria-label={label}>
      <defs>
        <filter id={`g${id}`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.8" /></filter>
        <linearGradient id={`f${id}`} gradientUnits="userSpaceOnUse" x1="0" y1={box[1]} x2="0" y2={box[1] + box[3]}>
          <stop offset="0" style={{ stopColor: fault ? 'var(--fig-bad-top)' : 'var(--fig-top)' }} />
          <stop offset="1" style={{ stopColor: fault ? 'var(--fig-bad-bot)' : 'var(--fig-bot)' }} />
        </linearGradient>
      </defs>
      {motion.floor !== false && <line x1={box[0]} x2={box[0] + box[2]} y1={104} y2={104} stroke={hue} strokeOpacity={0.3} />}
      <g stroke="var(--fig-prop)" strokeWidth={2} fill="var(--fig-prop-fill)">
        {props.rects.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx={1.5} />)}
        {props.lines.map(([a, b, c, d], i) => <line key={`l${i}`} x1={a} y1={b} x2={c} y2={d} />)}
      </g>
      <Body sk={sk} hue={hue} fill={`url(#f${id})`} farFill={fault ? 'var(--fig-bad-far)' : 'var(--fig-far)'} glow={`url(#g${id})`} />
      {mk && (
        <g className="fault-mark" style={{ transformOrigin: `${mk[0]}px ${mk[1]}px` }}>
          <circle cx={mk[0]} cy={mk[1]} r={11} fill="none" stroke={BAD} strokeWidth={2} strokeDasharray="4 3" />
          <path d={`M${mk[0] + 9} ${mk[1] - 17} l6 6 m0 -6 l-6 6`} stroke={BAD} strokeWidth={2.2} strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** The detailed mannequin: far limbs (dimmed), torso, neck and head, near limbs, then guide lines and joint points. */
function Body({ sk, hue, fill, farFill, glow }: { sk: Skeleton; hue: string; fill: string; farFill: string; glow: string }) {
  const b = bodyParts(sk);
  const part = (d: string, f: string, op = 1) => (
    <g opacity={op}>
      <path d={d} fill="none" stroke={hue} strokeWidth={3.2} opacity={0.35} filter={glow} />
      <path d={d} fill={f} stroke={hue} strokeWidth={1.25} strokeLinejoin="round" />
    </g>
  );
  const dot = (p: P, i: number, op: number) => <circle key={i} cx={p[0]} cy={p[1]} r={1.5} fill={hue} opacity={op} />;
  return (
    <g>
      {part(b.legs[1], farFill, 0.6)}
      {part(b.arms[1], farFill, 0.6)}
      {b.joints.far.map((p, i) => dot(p, i, 0.4))}
      {part(b.torso, fill)}
      {part(b.head, fill)}
      <path d={`M${b.visor[0][0]} ${b.visor[0][1]} L${b.visor[1][0]} ${b.visor[1][1]}`} stroke={hue} strokeWidth={1.3} strokeLinecap="round" opacity={0.75} />
      {part(b.legs[0], fill)}
      {part(b.arms[0], fill)}
      <g fill="none" stroke={hue} strokeWidth={0.6} strokeLinecap="round" opacity={0.45}>{b.lines.map((d, i) => <path key={i} d={d} />)}</g>
      {b.joints.near.map((p, i) => dot(p, i + 10, 0.9))}
    </g>
  );
}
