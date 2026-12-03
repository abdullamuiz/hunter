import { useEffect, useId, useMemo, useState } from 'react';
import type { FormPattern, FormProp } from '@/engine/form';
import { usePrefersReducedMotion } from '@/lib/hooks';
import { L, markPoint, motionBox, poseAt, propShapes, solve, type Motion, type P, type Skeleton } from './poses';

const GOOD = '#22d3ee';
const BAD = '#ff5470';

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
      <defs><filter id={`g${id}`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" /></filter></defs>
      {motion.floor !== false && <line x1={box[0]} x2={box[0] + box[2]} y1={104} y2={104} stroke={hue} strokeOpacity={0.3} />}
      <g stroke="#3d5a86" strokeWidth={2} fill="#0b1830">
        {props.rects.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx={1.5} />)}
        {props.lines.map(([a, b, c, d], i) => <line key={`l${i}`} x1={a} y1={b} x2={c} y2={d} />)}
      </g>
      <Body sk={sk} stroke={hue} extra={4} glow={`url(#g${id})`} />
      <Body sk={sk} stroke={hue} extra={2.4} />
      <Body sk={sk} stroke={fault ? '#2a0f1a' : '#0d1d38'} extra={0} far="#14284a" />
      {mk && (
        <g className="fault-mark" style={{ transformOrigin: `${mk[0]}px ${mk[1]}px` }}>
          <circle cx={mk[0]} cy={mk[1]} r={11} fill="none" stroke={BAD} strokeWidth={2} strokeDasharray="4 3" />
          <path d={`M${mk[0] + 9} ${mk[1] - 17} l6 6 m0 -6 l-6 6`} stroke={BAD} strokeWidth={2.2} strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

const W = { torso: 14, upper: 7, fore: 6, thigh: 10, shin: 7.5, foot: 5 };

/** One drawing pass. Far limbs first (dimmer when `far` is set), then torso and head, then near limbs. */
function Body({ sk, stroke, extra, glow, far }: { sk: Skeleton; stroke: string; extra: number; glow?: string; far?: string }) {
  const seg = (a: P, b: P, w: number, c = stroke) => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w + extra} />;
  const limbs = (i: 0 | 1, c: string) => (
    <g key={i}>
      {seg(sk.hip, sk.knees[i], W.thigh, c)}{seg(sk.knees[i], sk.ankles[i], W.shin, c)}{seg(sk.ankles[i], sk.toes[i], W.foot, c)}
      {seg(sk.shoulder, sk.elbows[i], W.upper, c)}{seg(sk.elbows[i], sk.hands[i], W.fore, c)}
    </g>
  );
  return (
    <g strokeLinecap="round" fill="none" filter={glow} opacity={glow ? 0.35 : 1}>
      {limbs(1, far ?? stroke)}
      <path d={`M${sk.hip[0]} ${sk.hip[1]} Q${sk.spineCtrl[0]} ${sk.spineCtrl[1]} ${sk.shoulder[0]} ${sk.shoulder[1]}`} stroke={stroke} strokeWidth={W.torso + extra} />
      {sk.belly && <circle cx={sk.belly.c[0]} cy={sk.belly.c[1]} r={sk.belly.r + extra / 2} fill={stroke} stroke="none" />}
      <circle cx={sk.head[0]} cy={sk.head[1]} r={L.headR + extra / 2} fill={stroke} stroke="none" />
      {limbs(0, stroke)}
    </g>
  );
}
