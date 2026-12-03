// Detailed side-view body for the Form Coach: shaped torso (chest, waist, pelvis), tapered limbs with muscle bellies,
// neck, head, mitten hands and wedge feet, plus joint points. Same faceless mannequin language as HunterFigure.
import type { P, Skeleton } from './poses';

const add = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const unit = (a: P): P => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
const perp = (u: P): P => [-u[1], u[0]];
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Closed smooth outline through points (Catmull-Rom turned into cubic Béziers). */
export function smooth(pts: P[]): string {
  const n = pts.length;
  const at = (i: number) => pts[(i + n) % n];
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1: P = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: P = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d + 'Z';
}

/** Half-widths along a limb at t = 0, 0.3, 0.65, 1 for the concave (inside of the bend) and convex side. */
interface Profile { inner: [number, number, number, number]; outer: [number, number, number, number] }
const TS = [0, 0.3, 0.65, 1];

/** A tapered limb from a to b. `side` (+1/-1) says which normal is the inside of the joint bend (where muscle bellies sit). */
function limb(a: P, b: P, pr: Profile, side: number): string {
  const u = unit(sub(b, a)), n = perp(u);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const inn = TS.map((t, i) => add(add(a, u, t * len), n, side * pr.inner[i]));
  const out = TS.map((t, i) => add(add(a, u, t * len), n, -side * pr.outer[i]));
  const endCap = add(b, u, (pr.inner[3] + pr.outer[3]) / 2.2);
  const startCap = add(a, u, -(pr.inner[0] + pr.outer[0]) / 2.2);
  return smooth([...inn, endCap, ...out.reverse(), startCap]);
}

/** Which side of the line a→c the point b sits on (+1/-1). */
const sideOf = (a: P, b: P, c: P) => (((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) >= 0 ? 1 : -1);

const ARM_UP: Profile = { inner: [3.3, 3.9, 3.3, 2.5], outer: [3.6, 3.2, 2.9, 2.6] };
const ARM_LOW: Profile = { inner: [2.5, 2.9, 2.2, 1.6], outer: [2.6, 2.6, 2.0, 1.6] };
const THIGH: Profile = { inner: [5.2, 5.0, 4.2, 3.4], outer: [5.6, 5.6, 4.6, 3.6] };
const SHIN: Profile = { inner: [3.4, 4.1, 2.9, 2.0], outer: [3.4, 2.9, 2.4, 2.1] };

export interface BodyParts {
  /** Arm and leg outlines, index 0 = near side, 1 = far side. */
  legs: [string, string];
  arms: [string, string];
  torso: string;
  head: string;
  /** Short visor line on the face side of the head, so you can see where the head points. */
  visor: [P, P];
  /** Faint anatomy guide lines (front line of the torso, rib arc, kneecaps). */
  lines: string[];
  joints: { near: P[]; far: P[] };
}

/** Torso outline along the spine curve: pelvis → waist → ribcage → shoulders. `face` flips which side is the chest. */
function torso(sk: Skeleton): { path: string; seam: P[]; rib: P[] } {
  const q = (t: number): P => {
    const a = sk.hip, c = sk.spineCtrl, b = sk.shoulder, m = 1 - t;
    return [m * m * a[0] + 2 * m * t * c[0] + t * t * b[0], m * m * a[1] + 2 * m * t * c[1] + t * t * b[1]];
  };
  const tan = (t: number): P => unit(sub(q(Math.min(1, t + 0.02)), q(Math.max(0, t - 0.02))));
  const ts = [0, 0.18, 0.4, 0.6, 0.8, 1];
  const frontW = [6.2, 6.4, 6.0, 7.4, 7.2, 4.6]; // belly/chest side
  const backW = [7.4, 6.6, 5.4, 6.0, 6.8, 5.4]; // glutes, lower back, upper back
  const fr: P[] = [], bk: P[] = [], seam: P[] = [];
  ts.forEach((t, i) => {
    const p = q(t), n = perp(tan(t));
    fr.push(add(p, n, sk.face * frontW[i]));
    bk.push(add(p, n, -sk.face * backW[i]));
    if (i > 0 && i < 5) seam.push(add(p, n, sk.face * 1.2));
  });
  if (sk.belly) {
    const n = perp(tan(0.42));
    fr[2] = add(fr[2], n, sk.face * sk.belly.r * 0.9);
  }
  const top = add(sk.shoulder, sk.d, 3.2), bottom = add(sk.hip, sk.d, -5.5);
  const rib = [0.52, 0.66, 0.8].map((t, i) => add(q(t), perp(tan(t)), sk.face * [4.8, 7.2, 6.4][i]));
  return { path: smooth([bottom, ...fr, top, ...bk.reverse()]), seam, rib };
}

export function bodyParts(sk: Skeleton): BodyParts {
  const leg = (i: 0 | 1) => {
    const s = sideOf(sk.hip, sk.knees[i], sk.ankles[i]);
    // The knee points forward, so the inside of the bend (hamstrings, calf) is on the other side.
    const thigh = limb(sk.hip, sk.knees[i], THIGH, -s);
    const shin = limb(sk.knees[i], sk.ankles[i], SHIN, -s);
    const u = unit(sub(sk.toes[i], sk.ankles[i])), v = perp(u);
    const a = sk.ankles[i];
    const foot = smooth([add(add(a, u, -1.5), v, -2.4), add(add(a, u, -3.6), v, 0.8), add(add(a, u, -2.6), v, 3), add(add(a, u, 8), v, 3), add(add(a, u, 10), v, 1.6), add(add(a, u, 4), v, -1.6)]);
    return `${thigh} ${shin} ${foot}`;
  };
  const arm = (i: 0 | 1) => {
    const s = sideOf(sk.shoulder, sk.elbows[i], sk.hands[i]);
    const upper = limb(sk.shoulder, sk.elbows[i], ARM_UP, -s);
    const fore = limb(sk.elbows[i], sk.hands[i], ARM_LOW, -s);
    // Hands planted on the floor lie flat, fingers forward; otherwise they continue the forearm.
    const h = sk.hands[i];
    const flat = h[1] >= 99;
    const u = flat ? ([sk.toes[0][0] >= sk.ankles[0][0] ? 1 : -1, 0] as P) : unit(sub(h, sk.elbows[i]));
    const v = perp(u);
    const hand = smooth([add(add(h, u, -1), v, -1.9), add(add(h, u, 4.5), v, -1.7), add(add(h, u, 6.8), v, 0), add(add(h, u, 4.5), v, 1.8), add(add(h, u, -1), v, 1.9)]);
    return `${upper} ${fore} ${hand}`;
  };
  const t = torso(sk);
  const hd = unit(sub(sk.head, sk.shoulder));
  const neckBase = add(sk.shoulder, sk.d, 1);
  const neck = limb(neckBase, add(sk.head, hd, -4), { inner: [3, 2.6, 2.6, 2.6], outer: [3, 2.6, 2.6, 2.6] }, 1);
  // Head: an egg, a little longer front-to-back, with the jaw on the face side.
  const hn = perp(hd), f = sk.face;
  const H = sk.head;
  const head = smooth([add(H, hd, 8.4), add(add(H, hd, 5.6), hn, f * 6.4), add(add(H, hd, -1), hn, f * 7.6), add(add(H, hd, -6.4), hn, f * 4.6), add(add(H, hd, -7.6), hn, -f * 1.5), add(add(H, hd, -2), hn, -f * 7.6), add(add(H, hd, 5), hn, -f * 6.6)]);
  const visor: [P, P] = [add(add(H, hd, 1.6), hn, f * 3.4), add(add(H, hd, 1.2), hn, f * 7)];
  const knee = (i: 0 | 1) => {
    const kd = unit(sub(sk.knees[i], sk.hip)), s = sideOf(sk.hip, sk.knees[i], sk.ankles[i]);
    const c = add(sk.knees[i], perp(kd), s * -3.2);
    return `M${r1(c[0])} ${r1(c[1])} m-1.6 0 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0`;
  };
  const frontLine = `M${t.seam.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(' L')}`;
  const ribArc = `M${t.rib.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(' L')}`;
  return {
    legs: [leg(0), leg(1)], arms: [arm(0), arm(1)], torso: `${t.path} ${neck}`, head,
    visor, lines: [frontLine, ribArc, knee(0)],
    joints: {
      near: [sk.shoulder, sk.elbows[0], sk.hands[0], sk.hip, sk.knees[0], sk.ankles[0]],
      far: [sk.elbows[1], sk.hands[1], sk.knees[1], sk.ankles[1]],
    },
  };
}
