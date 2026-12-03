// Keyframed side-view poses for the Form Coach mannequin. Original art: a faceless figure solved from a few
// key points (hip, torso angle, hands, feet) with two-bone IK for elbows and knees. Floor at y = 104.
import type { FormPattern, FormProp } from '@/engine/form';

export type P = [number, number];
/** Which way an elbow or knee bends: front (+x when facing right), back, up or down. */
export type Bend = 'f' | 'b' | 'u' | 'd';
/** A hand: an absolute point, a point in the torso frame ({ rel: [along, across] } from the shoulder), or hanging straight down. */
export type Hand = P | { rel: P } | 'down';

export interface Pose {
  hip: P;
  /** Torso direction hip → shoulder in degrees (0 = right, -90 = up). */
  torso: number;
  /** Spine bulge in px, positive towards the torso's left-hand normal. Used to show a rounded or arched back. */
  spine?: number;
  /** Head tilt relative to the torso, degrees. */
  head?: number;
  /** Belly circle radius (breathing, doming). */
  belly?: number;
  hands: [Hand, Hand];
  feet: [P, P];
  /** Toe pitch per foot in degrees (positive = toes down, heel up). */
  toe?: [number, number];
  knee?: [Bend, Bend];
  elbow?: [Bend, Bend];
  /** Explicit knee points (overrides IK; for side-lying moves). */
  knees?: [P, P];
  /** 1 = chest on the torso's left-hand normal (standing facing right, prone, sitting up); -1 = lying face up. */
  face?: 1 | -1;
}

export type Mark = 'hip' | 'back' | 'head' | 'knee' | 'heel' | 'belly' | 'elbow';
export interface Motion { frames: Pose[]; mode: 'pingpong' | 'cycle'; period: number; floor?: boolean; mark?: Mark }

export const L = { torso: 44, neck: 4, headR: 8, upper: 22, fore: 21, thigh: 27, shin: 26, foot: 9 };
const FLOOR = 104;

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const len = (a: P) => Math.hypot(a[0], a[1]);
const unit = (a: P): P => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const along = (a: P, d: P, k: number): P => [a[0] + d[0] * k, a[1] + d[1] * k];
const deg = (r: number) => (r * 180) / Math.PI;
const dir = (d: number): P => [Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)];

/** A rigid body line pivoting at the feet: ankles on y = ay, `bodyLen` from the shoulder S. */
function rigid(S: P, ay: number, bodyLen = 97, legLen = 53, ankleX?: number) {
  const ankle: P = ankleX !== undefined ? [ankleX, ay] : [S[0] - Math.sqrt(Math.max(0, bodyLen ** 2 - (ay - S[1]) ** 2)), ay];
  const u = unit(sub(S, ankle));
  const s2 = along(ankle, u, bodyLen);
  const hip = along(ankle, u, legLen);
  return { ankle, hip, torso: deg(Math.atan2(s2[1] - hip[1], s2[0] - hip[0])), S: s2 };
}

const m = (frames: Pose[], extra: Partial<Motion> = {}): Motion => ({ frames, mode: 'pingpong', period: 2600, floor: true, ...extra });
const patch = (mo: Motion, fn: (p: Pose, i: number) => Partial<Pose>, extra: Partial<Motion> = {}): Motion =>
  ({ ...mo, ...extra, frames: mo.frames.map((p, i) => ({ ...p, ...fn(p, i) })) });

// ---------- push-ups (floor, table, wall, feet up) ----------
function pushup(prop: FormProp): Motion {
  const hand: P = prop === 'wall' ? [156, 14] : prop === 'table' ? [140, 70] : [128, 102];
  const reach: P = prop === 'wall' ? [-41, 0] : [-2, -41];
  const ay = prop === 'feetUp' ? 74 : prop === 'wall' ? 101 : 100;
  const top = rigid(along(hand, reach, 1), ay);
  const bottomS = along(along(hand, reach, 0.38), prop === 'wall' ? [0, 1] : [1, 0], 6);
  const bot = rigid(bottomS, ay, 97, 53, top.ankle[0]);
  const elbow: [Bend, Bend] = prop === 'wall' ? ['d', 'd'] : ['b', 'b'];
  const pose = (r: ReturnType<typeof rigid>): Pose => ({ hip: r.hip, torso: r.torso, hands: [hand, [hand[0] - 3, hand[1]]], feet: [r.ankle, [r.ankle[0] - 2, r.ankle[1] - 1]], elbow, knee: ['d', 'd'] });
  return m([pose(top), pose(bot)]);
}

function pushupFaults(prop: FormProp): Record<string, Motion> {
  const g = pushup(prop);
  const toward = (p: Pose, dy: number): Partial<Pose> => {
    const hip: P = [p.hip[0], p.hip[1] + dy];
    const S = along(p.hip, dir(p.torso), L.torso);
    return { hip, torso: deg(Math.atan2(S[1] - hip[1], S[0] - hip[0])) };
  };
  return {
    sag: patch(g, (p) => ({ ...toward(p, 10), knee: ['d', 'd'] }), { mark: 'hip' }),
    pike: patch(g, (p) => ({ ...toward(p, -15), knee: ['u', 'u'] }), { mark: 'hip' }),
    headDrop: patch(g, () => ({ head: 40 }), { mark: 'head' }),
  };
}

// ---------- planks ----------
const plankS: P = [128, 80];
const plank = (() => {
  const r = rigid(plankS, 100);
  const base: Pose = { hip: r.hip, torso: r.torso, hands: [[149, 102], [146, 102]], feet: [r.ankle, [r.ankle[0] - 2, r.ankle[1] - 1]], elbow: ['d', 'd'] };
  return m([base, { ...base, hip: [r.hip[0], r.hip[1] - 0.8] }], { period: 3200 });
})();
const sidePlank = (() => {
  const r = rigid(plankS, 101, 71, 27);
  const base: Pose = { hip: r.hip, torso: r.torso, hands: [[149, 102], [r.hip[0] + 8, r.hip[1] - 8]], feet: [[38, 95], [36, 94]], elbow: ['d', 'u'], knee: ['d', 'd'] };
  return m([base, { ...base, hip: [r.hip[0], r.hip[1] - 1] }], { period: 3200 });
})();
const lowerHip = (mo: Motion, dy: number, mark: Mark = 'hip') => patch(mo, (p) => {
  const S = along(p.hip, dir(p.torso), L.torso);
  const hip: P = [p.hip[0], p.hip[1] + dy];
  return { hip, torso: deg(Math.atan2(S[1] - hip[1], S[0] - hip[0])), knee: [dy > 0 ? 'd' : 'u', dy > 0 ? 'd' : 'u'] };
}, { mark });

// ---------- lying ----------
const deadbug = m([
  { face: -1, hip: [88, 97], torso: 0, hands: [[134, 54], [131, 54]], feet: [[114, 70], [112, 70]], knee: ['u', 'u'], elbow: ['u', 'u'] },
  { face: -1, hip: [88, 97], torso: 0, hands: [[172, 92], [131, 54]], feet: [[114, 70], [38, 84]], knee: ['u', 'u'], elbow: ['u', 'u'] },
]);
const hollow = m([
  { face: -1, hip: [95, 96], torso: -15, hands: [[178, 74], [175, 74]], feet: [[45, 84], [44, 85]], knee: ['u', 'u'], elbow: ['u', 'u'] },
  { face: -1, hip: [95, 96.6], torso: -14, hands: [[178, 75], [175, 75]], feet: [[45, 85], [44, 86]], knee: ['u', 'u'], elbow: ['u', 'u'] },
], { period: 3000 });
const bridgeBase: Pose = { face: -1, hip: [98, 97], torso: 0, head: 0, hands: [[99, 102], [97, 102]], feet: [[64, 101], [62, 101]], knee: ['u', 'u'], elbow: ['u', 'u'] };
const bridge = m([bridgeBase, { ...bridgeBase, hip: [100, 74], torso: 28.7, head: -28 }]);
const situp = m([
  { hip: [104, 96], torso: -172, head: 0, hands: [{ rel: [-12, 7] }, { rel: [-11, 8] }], feet: [[150, 101], [147, 101]], knee: ['u', 'u'], elbow: ['f', 'f'] },
  { hip: [104, 96], torso: -95, head: 10, hands: [{ rel: [-12, 7] }, { rel: [-11, 8] }], feet: [[150, 101], [147, 101]], knee: ['u', 'u'], elbow: ['f', 'f'] },
]);
const press = m([
  { hip: [118, 64], torso: 180, hands: [[76, 21], [73, 21]], feet: [[150, 101], [147, 101]], knee: ['u', 'u'], elbow: ['d', 'd'] },
  { hip: [118, 64], torso: 180, hands: [[78, 45], [75, 45]], feet: [[150, 101], [147, 101]], knee: ['u', 'u'], elbow: ['d', 'd'] },
]);
const curl = m([
  { face: -1, hip: [100, 92], torso: 180, hands: [[20, 101], [18, 101]], feet: [[152, 94], [150, 94]], knee: ['d', 'd'], elbow: ['u', 'u'] },
  { face: -1, hip: [100, 92], torso: 180, hands: [[20, 101], [18, 101]], feet: [[120, 66], [118, 66]], knee: ['d', 'd'], elbow: ['u', 'u'] },
]);
const breathing = m([
  { face: -1, hip: [90, 97], torso: 0, belly: 0, hands: [[112, 89], [100, 90]], feet: [[64, 101], [62, 101]], knee: ['u', 'u'], elbow: ['u', 'u'] },
  { face: -1, hip: [90, 97], torso: -1.5, belly: 4, hands: [[112, 87], [100, 88]], feet: [[64, 101], [62, 101]], knee: ['u', 'u'], elbow: ['u', 'u'] },
], { period: 5000 });
const clamshell = m([
  { hip: [88, 92], torso: 0, hands: [[120, 101], [174, 98]], feet: [[62, 96], [62, 99]], knees: [[76, 92], [77, 97]], elbow: ['u', 'u'] },
  { hip: [88, 92], torso: 0, hands: [[120, 101], [174, 98]], feet: [[62, 96], [62, 99]], knees: [[74, 70], [77, 97]], elbow: ['u', 'u'] },
]);

// ---------- quadruped ----------
const birddog = m([
  { hip: [88, 75], torso: -21, head: 21, hands: [[130, 102], [127, 102]], feet: [[60, 100], [58, 99]], knee: ['d', 'd'], elbow: ['b', 'b'] },
  { hip: [88, 75], torso: -21, head: 21, hands: [[172, 58], [127, 102]], feet: [[60, 100], [36, 74]], knee: ['d', 'd'], elbow: ['b', 'b'] },
]);

// ---------- standing ----------
const stand = (hip: P = [98, 48]): Pose => ({ hip, torso: -90, hands: [[101, 47], [98, 47]], feet: [[100, 101], [97, 101]], knee: ['f', 'f'], elbow: ['b', 'b'] });
function squat(prop: FormProp): Motion {
  const bottomHip: P = prop === 'chair' ? [74, 72] : [76, 76];
  return m([stand(), { ...stand(bottomHip), torso: -52, hands: [[144, 40], [141, 40]] }]);
}
const lunge = m([
  { hip: [94, 50], torso: -88, hands: [[100, 52], [97, 52]], feet: [[124, 101], [64, 94]], toe: [0, 50], knee: ['f', 'd'], elbow: ['b', 'b'] },
  { hip: [92, 76], torso: -88, hands: [[98, 78], [95, 78]], feet: [[124, 101], [64, 94]], toe: [0, 50], knee: ['f', 'd'], elbow: ['b', 'b'] },
]);
const hinge = m([
  { ...stand(), hands: ['down', 'down'] },
  { ...stand([84, 50]), torso: -12, head: 8, hands: ['down', 'down'] },
]);
const overhead = m([
  { ...stand(), hands: [[106, 4], [104, 5]], elbow: ['d', 'd'] },
  { ...stand(), hands: [[100, -38], [98, -38]], elbow: ['d', 'd'] },
]);
const pallof = m([
  { ...stand(), hands: [[112, 18], [110, 19]], elbow: ['d', 'd'] },
  { ...stand(), hands: [[140, 18], [138, 19]], elbow: ['d', 'd'] },
]);
const walkFrames = (lean: number, run: boolean): Pose[] => {
  const hy = run ? 38 : 47;
  const h = (fwd: boolean): P => (fwd ? [run ? 114 : 112, run ? 34 : 46] : [run ? 92 : 88, hy]);
  const fr = (a: P, b: P, ta: number, tb: number, hip: P, fwd: boolean): Pose =>
    ({ hip, torso: lean, hands: [h(!fwd), h(fwd)], feet: [a, b], toe: [ta, tb], knee: ['f', 'f'], elbow: run ? ['b', 'b'] : ['f', 'f'] });
  const stance: P = [run ? 98 : 102, 101], front: P = [run ? 116 : 120, 100], back: P = run ? [74, 88] : [80, 98], swing: P = run ? [106, 80] : [98, 88];
  return [
    fr(front, back, -10, run ? 30 : 40, [100, run ? 51 : 49], true),
    { ...fr(stance, swing, 0, 20, [100, run ? 46 : 47], true), hands: [[100, hy], [100, hy]] },
    fr(back, front, run ? 30 : 40, -10, [100, run ? 51 : 49], false),
    { ...fr(swing, stance, 20, 0, [100, run ? 46 : 47], false), hands: [[100, hy], [100, hy]] },
  ];
};
const walk = m(walkFrames(-86, false), { mode: 'cycle', period: 1200 });
const run = m(walkFrames(-78, true), { mode: 'cycle', period: 760 });

// ---------- pulling ----------
const rowTop = rigid([132, 67], 100, 97, 53, 41);
const rowBot = rigid([138, 96], 100, 97, 53, 41);
const rowPose = (r: ReturnType<typeof rigid>): Pose => ({ face: -1, hip: r.hip, torso: r.torso, hands: [[142, 54], [139, 54]], feet: [r.ankle, [r.ankle[0] - 2, r.ankle[1] - 1]], elbow: ['d', 'd'], knee: ['d', 'd'] });
const row = m([rowBot, rowTop].map(rowPose));
function hang(name: string): Motion {
  const p = (hy: number, ay: number): Pose => ({ hip: [100, hy], torso: -90, hands: [[100, -28], [97, -28]], feet: [[100, ay], [98, ay]], elbow: ['f', 'f'], knee: ['f', 'f'] });
  const hold = /dead hang/i.test(name);
  return m(hold ? [p(57, 110), p(55, 108)] : [p(57, 110), p(26, 79)], { floor: false, period: hold ? 3000 : 2800 });
}

export function goodMotion(pattern: FormPattern, prop: FormProp, name = ''): Motion {
  switch (pattern) {
    case 'pushup': return pushup(prop);
    case 'pike': return m([
      { hip: [88, 52], torso: 19.5, hands: [[138, 104], [135, 104]], feet: [[62, 100], [60, 99]], elbow: ['b', 'b'], knee: ['u', 'u'] },
      { hip: [90, 58], torso: 40, hands: [[138, 104], [135, 104]], feet: [[62, 100], [60, 99]], elbow: ['b', 'b'], knee: ['u', 'u'] },
    ]);
    case 'press': return press;
    case 'overhead': return overhead;
    case 'plank': return plank;
    case 'sidePlank': return sidePlank;
    case 'deadbug': return deadbug;
    case 'hollow': return hollow;
    case 'squat': return squat(prop);
    case 'lunge': return lunge;
    case 'bridge': return bridge;
    case 'situp': return situp;
    case 'walk': return walk;
    case 'run': return run;
    case 'row': return row;
    case 'hang': return hang(name);
    case 'hinge': return hinge;
    case 'clamshell': return clamshell;
    case 'birddog': return birddog;
    case 'breathing': return breathing;
    case 'pallof': return pallof;
    case 'curl': return curl;
  }
}

/** Fault animations by fault id; a fault missing here is described in words only (e.g. front-view knee cave). */
export function faultMotions(pattern: FormPattern, prop: FormProp, name = ''): Record<string, Motion> {
  const g = goodMotion(pattern, prop, name);
  const last = (fn: (p: Pose) => Partial<Pose>, mark: Mark) => patch(g, (p, i) => (i === g.frames.length - 1 ? fn(p) : {}), { mark });
  switch (pattern) {
    case 'pushup': return pushupFaults(prop);
    case 'pike': return { drop: lowerHip(g, 14), headDrop: patch(g, () => ({ head: 45 }), { mark: 'head' }) };
    case 'press': return { arch: last(() => ({ hip: [118, 52], torso: 164.7, spine: 6 }), 'back') };
    case 'overhead': return { arch: last(() => ({ torso: -103, spine: 6, hands: [[88, -36], [86, -36]] }), 'back') };
    case 'plank': return { sag: lowerHip(g, 10), pike: lowerHip(g, -14), reach: patch(g, () => ({ hands: [[163, 102], [160, 102]] }), { mark: 'elbow' }) };
    case 'sidePlank': return { sag: lowerHip(g, 8) };
    case 'deadbug': return { arch: last((p) => ({ spine: -7, feet: [p.feet[0], [36, 99]] }), 'back') };
    case 'hollow': return { arch: patch(g, (p) => ({ spine: -8, feet: [[44, 96], [43, 97]], hip: p.hip }), { mark: 'back' }) };
    case 'squat': return {
      heels: last(() => ({ hip: [82, 70], torso: -45, feet: [[103, 95], [100, 95]], toe: [45, 45] }), 'heel'),
      rounded: last(() => ({ torso: -38, spine: -8, head: 25 }), 'back'),
    };
    case 'lunge': return { kneeForward: last(() => ({ hip: [104, 74], torso: -65, feet: [[124, 97], [70, 95]], toe: [35, 50] }), 'knee') };
    case 'bridge': return { arch: last(() => ({ hip: [100, 64], torso: 38, spine: -7, head: -38 }), 'back') };
    case 'situp': return { neck: patch(g, (p, i) => ({ hands: [{ rel: [8, -6] }, { rel: [7, -7] }], head: i ? 45 : 20, torso: i ? -120 : p.torso, elbow: ['u', 'u'] }), { mark: 'head' }) };
    case 'walk': return { slouch: patch(g, () => ({ torso: -72, spine: -6, head: 32 }), { mark: 'back' }) };
    case 'run': return { overstride: patch(g, (p, i) => (i % 2 === 0 ? { torso: -95, feet: i === 0 ? [[136, 100], p.feet[1]] : [p.feet[0], [136, 100]], toe: i === 0 ? [-25, p.toe![1]] : [p.toe![0], -25] } : {}), { mark: 'heel' }) };
    case 'row': return { sag: lowerHip(g, 9), neck: patch(g, () => ({ head: -40 }), { mark: 'head' }) };
    case 'hang': return { swing: m([
      { hip: [106, 57], torso: -96, hands: [[100, -28], [97, -28]], feet: [[124, 106], [122, 106]], elbow: ['f', 'f'], knee: ['b', 'b'] },
      { hip: [94, 57], torso: -84, hands: [[100, -28], [97, -28]], feet: [[78, 104], [76, 104]], elbow: ['f', 'f'], knee: ['b', 'b'] },
    ], { floor: false, period: 1400, mark: 'hip' }) };
    case 'hinge': return { rounded: last(() => ({ spine: -9, head: 35 }), 'back'), squatting: last(() => ({ hip: [90, 68], torso: -48, head: 10 }), 'knee') };
    case 'clamshell': return { rollBack: last(() => ({ torso: -12, hip: [90, 86], knees: [[90, 66], [77, 97]] }), 'hip') };
    case 'birddog': return { arch: last((p) => ({ spine: 7, feet: [p.feet[0], [42, 48]] }), 'back') };
    case 'breathing': return { doming: last(() => ({ belly: 9 }), 'belly') };
    case 'pallof': return { lean: last(() => ({ torso: -75, spine: 5, hip: [94, 48] }), 'back') };
    case 'curl': return { hips: last(() => ({ hip: [98, 80], torso: 175 }), 'hip') };
  }
}

// ---------- solving ----------
export interface Skeleton {
  hip: P; shoulder: P; spineCtrl: P; head: P; belly?: { c: P; r: number };
  /** Torso direction (hip → shoulder) and which side the chest is on. */
  d: P; face: 1 | -1;
  elbows: [P, P]; hands: [P, P]; knees: [P, P]; ankles: [P, P]; toes: [P, P];
}

function joint(a: P, t: P, l1: number, l2: number, bend: Bend): P {
  const dx = t[0] - a[0], dy = t[1] - a[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01) || 0.01;
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  const ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1);
  const mid: P = [a[0] + k * ux, a[1] + k * uy];
  const c1: P = [mid[0] - h * uy, mid[1] + h * ux], c2: P = [mid[0] + h * uy, mid[1] - h * ux];
  const pick = { f: c1[0] >= c2[0], b: c1[0] < c2[0], u: c1[1] <= c2[1], d: c1[1] > c2[1] }[bend];
  return pick ? c1 : c2;
}

export function solve(p: Pose): Skeleton {
  const d = dir(p.torso);
  const n: P = [-d[1], d[0]];
  const shoulder = along(p.hip, d, L.torso);
  const mid = along(p.hip, d, L.torso / 2);
  const spineCtrl = along(mid, n, (p.spine ?? 0) * 2);
  const head = along(shoulder, dir(p.torso + (p.head ?? 0)), L.neck + L.headR);
  const hand = (h: Hand): P => (h === 'down' ? [shoulder[0] + 2, shoulder[1] + 42] : 'rel' in (h as object) ? along(along(shoulder, d, (h as { rel: P }).rel[0]), n, (h as { rel: P }).rel[1]) : (h as P));
  const hands: [P, P] = [hand(p.hands[0]), hand(p.hands[1])];
  const eb = p.elbow ?? ['b', 'b'], kb = p.knee ?? ['f', 'f'];
  const elbows: [P, P] = [joint(shoulder, hands[0], L.upper, L.fore, eb[0]), joint(shoulder, hands[1], L.upper, L.fore, eb[1])];
  const knees: [P, P] = p.knees ?? [joint(p.hip, p.feet[0], L.thigh, L.shin, kb[0]), joint(p.hip, p.feet[1], L.thigh, L.shin, kb[1])];
  // Feet point the way the figure faces (right), pitched by `toe`.
  const toes = p.feet.map((a, i) => along(a, dir(p.toe?.[i] ?? 0), L.foot)) as [P, P];
  const belly = p.belly ? { c: along(along(p.hip, d, L.torso * 0.42), n, (p.face ?? 1) * 5), r: p.belly } : undefined;
  return { hip: p.hip, shoulder, spineCtrl, head, belly, d, face: p.face ?? 1, elbows, hands, knees, ankles: p.feet, toes };
}

const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;
function lerpAny<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number' && typeof b === 'number') return lerpN(a, b, t) as T;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((x, i) => lerpAny(x, b[i], t)) as T;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const o: Record<string, unknown> = {};
    for (const k of Object.keys(a as object)) o[k] = lerpAny((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k] ?? (a as Record<string, unknown>)[k], t);
    return o as T;
  }
  return a;
}

/** The pose at time `ms`: ping-pong eases between two frames; cycle walks through all frames in order. */
export function poseAt(mo: Motion, ms: number): Pose {
  const fr = mo.frames;
  if (fr.length === 1) return fr[0];
  if (mo.mode === 'pingpong') {
    const t = (1 - Math.cos((ms / mo.period) * Math.PI * 2)) / 2;
    return lerpAny(fr[0], fr[fr.length - 1], t);
  }
  const x = ((((ms % mo.period) + mo.period) % mo.period) / mo.period) * fr.length;
  const i = Math.floor(x) % fr.length;
  const t = x - Math.floor(x);
  return lerpAny(fr[i], fr[(i + 1) % fr.length], (1 - Math.cos(t * Math.PI)) / 2);
}

/** Where the red marker sits on a fault animation. */
export function markPoint(sk: Skeleton, mark: Mark): P {
  switch (mark) {
    case 'hip': return sk.hip;
    case 'back': return sk.spineCtrl;
    case 'head': return sk.head;
    case 'knee': return sk.knees[0];
    case 'heel': return sk.ankles[0];
    case 'belly': return sk.belly?.c ?? sk.spineCtrl;
    case 'elbow': return sk.elbows[0];
  }
}

/** Props drawn behind the figure, as simple shapes (rects and lines). */
export function propShapes(pattern: FormPattern, prop: FormProp): { rects: [number, number, number, number][]; lines: [number, number, number, number][] } {
  const rects: [number, number, number, number][] = [], lines: [number, number, number, number][] = [];
  const table = (top: number) => { rects.push([136, top, 54, 5]); lines.push([142, top + 5, 142, FLOOR], [184, top + 5, 184, FLOOR]); };
  if (pattern === 'pushup' && prop === 'table') table(70);
  if (pattern === 'pushup' && prop === 'wall') lines.push([158, FLOOR, 158, -20]);
  if (pattern === 'pushup' && prop === 'feetUp') { rects.push([22, 74, 32, 5]); lines.push([26, 79, 26, FLOOR], [50, 79, 50, FLOOR]); }
  if (pattern === 'row') table(54);
  if (pattern === 'squat' && prop === 'chair') { rects.push([50, 78, 30, 5]); lines.push([54, 83, 54, FLOOR], [76, 83, 76, FLOOR], [52, 78, 50, 46]); }
  if (pattern === 'press') { rects.push([46, 72, 92, 6]); lines.push([56, 78, 56, FLOOR], [128, 78, 128, FLOOR]); }
  if (pattern === 'hang') { lines.push([62, -28, 138, -28]); }
  return { rects, lines };
}

/** Bounding box of a motion (all frames, props, floor) for the SVG viewBox. */
export function motionBox(mo: Motion, pattern: FormPattern, prop: FormProp): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (p: P, r = 0) => { x0 = Math.min(x0, p[0] - r); y0 = Math.min(y0, p[1] - r); x1 = Math.max(x1, p[0] + r); y1 = Math.max(y1, p[1] + r); };
  for (let i = 0; i <= 8; i++) {
    const sk = solve(poseAt(mo, (mo.period * i) / 8 / (mo.mode === 'pingpong' ? 2 : 1)));
    [sk.hip, sk.shoulder, ...sk.elbows, ...sk.hands, ...sk.knees, ...sk.ankles, ...sk.toes].forEach((p) => add(p, 6));
    add(sk.head, L.headR + 4);
  }
  const pr = propShapes(pattern, prop);
  pr.rects.forEach(([x, y, w, h]) => { add([x, y]); add([x + w, y + h]); });
  pr.lines.forEach(([a, b, c, d]) => { add([a, b]); add([c, d]); });
  if (mo.floor !== false) add([x0, FLOOR + 3]);
  const pad = 6;
  return [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2];
}
