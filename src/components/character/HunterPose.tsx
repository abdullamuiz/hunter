import { useEffect, useId, useState } from 'react';
import type { Sex } from '@/engine/physique';
import { RANK_HUE } from './HunterFigure';

export type Pose = 'pushup' | 'situp' | 'bench';
type P = [number, number];

const add = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rad = (d: number) => (d * Math.PI) / 180;

/** Two-bone joint: the elbow between shoulder s and hand h, on the side `pick` prefers. */
function joint(s: P, h: P, l1: number, l2: number, pick: (a: P, b: P) => P): P {
  const dx = h[0] - s[0], dy = h[1] - s[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01) || 0.01;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const m: P = [s[0] + (a * dx) / d, s[1] + (a * dy) / d];
  return pick([m[0] - (hh * dy) / d, m[1] + (hh * dx) / d], [m[0] + (hh * dy) / d, m[1] - (hh * dx) / d]);
}

interface Seg { a: P; b: P; w: number }
interface Shape { segs: Seg[]; head: P; blobs: { c: P; r: number }[]; props?: JSX.Element; front?: JSX.Element }

/** Skeleton for a pose at phase t (0 = top, 1 = bottom of the rep). `fat` 0…1 thickens the body; women get wider hips. */
function shape(pose: Pose, t: number, sex: Sex, fat: number): Shape {
  const W = { torso: 15 + fat * 9, thigh: 10 + fat * 5, shin: 7.5 + fat * 2.5, arm: 7 + fat * 3, fore: 6 + fat * 2 };
  const hipR = (sex === 'female' ? 9.5 : 7.5) + fat * 5;
  if (pose === 'pushup') {
    const toe: P = [168, 98];
    const ang = rad(lerp(24, 9, t));
    const dir: P = [-Math.cos(ang), -Math.sin(ang)];
    const down: P = [-dir[1], dir[0]].map((v) => -v) as P; // perpendicular toward the floor
    const sh = add(toe, dir, 98), hip = add(toe, dir, 50), knee = add(toe, dir, 25);
    const hand: P = [168 - Math.cos(rad(24)) * 98 + 3, 98];
    const elbow = joint(sh, hand, 23, 23, (a, b) => (a[0] > b[0] ? a : b));
    return {
      segs: [{ a: toe, b: knee, w: W.shin }, { a: knee, b: hip, w: W.thigh }, { a: hip, b: sh, w: W.torso }, { a: sh, b: elbow, w: W.arm }, { a: elbow, b: hand, w: W.fore }, { a: toe, b: [toe[0] + 7, toe[1] - 2], w: 5 }],
      head: add(add(toe, dir, 111), down, -1),
      blobs: [{ c: add(add(toe, dir, 68), down, 4 + fat * 4), r: fat * 9 }, { c: hip, r: hipR }, ...(sex === 'female' ? [{ c: add(add(toe, dir, 86), down, 6), r: 5 }] : [])],
    };
  }
  if (pose === 'situp') {
    const hip: P = [104, 92], knee: P = [134, 66], foot: P = [160, 97];
    const ang = rad(lerp(98, 14, t));
    const dir: P = [-Math.cos(ang), -Math.sin(ang)];
    const front: P = [-dir[1], dir[0]];
    const sh = add(hip, dir, 46);
    const elbow = add(add(sh, front, 11), dir, -7);
    const hand = add(add(sh, front, 6), dir, -15);
    return {
      segs: [{ a: hip, b: knee, w: W.thigh }, { a: knee, b: foot, w: W.shin }, { a: foot, b: [foot[0] + 8, foot[1]], w: 5 }, { a: hip, b: sh, w: W.torso }, { a: sh, b: elbow, w: W.arm }, { a: elbow, b: hand, w: W.fore }],
      head: add(hip, dir, 59),
      blobs: [{ c: add(add(hip, dir, 18), front, 3 + fat * 4), r: fat * 9 }, { c: hip, r: hipR }, ...(sex === 'female' ? [{ c: add(add(hip, dir, 35), front, 6), r: 5 }] : [])],
    };
  }
  // bench press, lying on a flat bench
  const sh: P = [68, 63], hip: P = [118, 63], knee: P = [142, 70], foot: P = [150, 98];
  const hand: P = [70, lerp(22, 46, t)];
  const elbow = joint(sh, hand, 22, 22, (a, b) => (a[0] > b[0] ? a : b));
  return {
    segs: [{ a: hip, b: sh, w: W.torso }, { a: hip, b: knee, w: W.thigh }, { a: knee, b: foot, w: W.shin }, { a: foot, b: [foot[0] + 8, foot[1]], w: 5 }, { a: sh, b: elbow, w: W.arm }, { a: elbow, b: hand, w: W.fore }],
    head: [53, 62],
    blobs: [{ c: [96, 59 - fat * 4] as P, r: fat * 9 }, { c: hip, r: hipR }, ...(sex === 'female' ? [{ c: [78, 57] as P, r: 5 }] : [])],
    props: (
      <g>
        <rect x={42} y={72} width={100} height={6} rx={2} />
        <path d="M52 78 V99 M132 78 V99 M44 99 H62 M124 99 H140" fill="none" />
      </g>
    ),
    front: (
      <g fillOpacity={0.6}>
        <circle cx={hand[0]} cy={hand[1]} r={12} />
        <circle cx={hand[0]} cy={hand[1]} r={3.5} />
      </g>
    ),
  };
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Animated side view of the hunter doing a move (original art: the same faceless mannequin style as HunterFigure). */
export function HunterPose({ pose, sex, fat = 0.2, height = 90, animate = true, label }: { pose: Pose; sex: Sex; fat?: number; height?: number; animate?: boolean; label: string }) {
  const id = useId().replace(/:/g, '');
  const [t, setT] = useState(0.35);
  useEffect(() => {
    if (!animate || reduced()) return;
    let raf = 0, last = 0;
    const t0 = performance.now() + (pose === 'situp' ? 600 : 0);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return; // ~30 fps is plenty
      last = now;
      setT((1 - Math.cos(((now - t0) / 2200) * Math.PI * 2)) / 2);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [animate, pose]);
  const f = Math.max(0, Math.min(1, fat));
  const s = shape(pose, t, sex, f);
  const hue = RANK_HUE.E;
  const parts = (stroke: string, extra: number, glow?: boolean) => (
    <g stroke={stroke} strokeLinecap="round" fill={stroke} filter={glow ? `url(#pg${id})` : undefined} opacity={glow ? 0.35 : 1}>
      {s.segs.map((g, i) => <line key={i} x1={g.a[0]} y1={g.a[1]} x2={g.b[0]} y2={g.b[1]} strokeWidth={g.w + extra} />)}
      {s.blobs.filter((b) => b.r > 0.5).map((b, i) => <circle key={`b${i}`} cx={b.c[0]} cy={b.c[1]} r={b.r + extra / 2} stroke="none" />)}
      <circle cx={s.head[0]} cy={s.head[1]} r={9 + extra / 2} stroke="none" />
    </g>
  );
  return (
    <svg viewBox="30 10 150 95" style={{ width: '100%', maxWidth: (height * 150) / 95, height: 'auto' }} role="img" aria-label={label} className="hpose">
      <defs><filter id={`pg${id}`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" /></filter></defs>
      <line x1={34} y1={100} x2={176} y2={100} stroke={hue} strokeOpacity={0.25} strokeWidth={1} />
      {s.props && <g stroke={hue} strokeWidth={1.4} fill="var(--fig-prop-fill)">{s.props}</g>}
      {parts(hue, 4, true)}
      {parts(hue, 2.6)}
      {parts('var(--fig-top)', 0)}
      {s.front && <g stroke={hue} strokeWidth={1.4} fill="var(--fig-prop-fill)">{s.front}</g>}
    </svg>
  );
}
