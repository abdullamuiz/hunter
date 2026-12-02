import type { Build, Sex } from '@/engine/physique';

type P = [number, number];
const X = 100;
const fmt = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

/** Closed smooth path through points (Catmull-Rom → cubic Bézier). */
export function closedPath(pts: P[]): string {
  const n = pts.length;
  let d = `M${fmt(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1: P = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: P = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${fmt(c1)} ${fmt(c2)} ${fmt(p2)}`;
  }
  return d + 'Z';
}

/** Outline of a limb along a bone polyline with a half-width at each joint. */
function limb(bone: P[], w: number[]): string {
  const out: P[] = [], inn: P[] = [];
  bone.forEach((p, i) => {
    const a = bone[Math.max(0, i - 1)], b = bone[Math.min(bone.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    out.push([p[0] + nx * w[i], p[1] + ny * w[i]]);
    inn.push([p[0] - nx * w[i], p[1] - ny * w[i]]);
  });
  const end = bone[bone.length - 1], pre = bone[bone.length - 2];
  const cap: P = [end[0] + (end[0] - pre[0]) * 0.12, end[1] + (end[1] - pre[1]) * 0.12];
  return closedPath([...out, cap, ...inn.reverse()]);
}

const mirror = (pts: P[]): P[] => pts.map(([x, y]) => [2 * X - x, y] as P).reverse();

export interface FigureGeo {
  head: { cx: number; cy: number; rx: number; ry: number };
  torso: string; arms: string[]; legs: string[]; feet: { cx: number; cy: number }[];
  hands: { cx: number; cy: number; r: number }[];
  shorts: string; top?: string; hair: string;
  heart: P; chestW: number; waistW: number; shoulderW: number;
}

/** All shapes of the hunter figure for a sex and build. Pure: same input → same drawing. */
export function figureGeo(sex: Sex, b: Build): FigureGeo {
  const f = b.fat, m = b.muscle, fem = sex === 'female' ? 1 : 0;
  const head = { cx: X, cy: 50, rx: 18.5 + f * 4 - fem, ry: 23 + f * 1.5 };
  const nw = 7.5 + f * 4 + m * 2.5 - fem * 1.5;
  const sw = 37 + m * 11 + f * 5 - fem * 7;
  const tw = 31 + m * 6 + f * 9 - fem * 5;
  const cw = 31 + m * 7 + f * 11 - fem * 3;
  const ww = 23 + f * 24 - m - fem * 3;
  const bw = ww + f * 5;
  const hw = 30 + f * 12 + fem * 7;
  const right: P[] = [
    [X + nw, 80], [X + nw + (sw - nw) * 0.5, 88 - m * 2], [X + sw - 3, 94], [X + sw + 1, 104],
    [X + tw, 122], [X + cw, 136], [X + (cw + ww) / 2, 154], [X + ww, 172], [X + bw, 192], [X + hw, 212], [X + hw - 1, 232], [X + 3, 242],
  ];
  const torso = closedPath([...right, ...mirror(right)]);

  // Arms hang further out as the body gets wider.
  const sj: P = [X + sw - 5, 103];
  const elbow: P = [X + sw + 3 + f * 9, 168];
  const wrist: P = [X + sw + 6 + f * 13, 226];
  const aw = [9 + m * 5 + f * 4 - fem * 2, 7.5 + m * 4 + f * 5 - fem * 1.5, 5.5 + f * 3 + m * 1.5, 6 + m * 2.5 + f * 3 - fem, 4 + f];
  const armBone: P[] = [sj, [(sj[0] + elbow[0]) / 2, (sj[1] + elbow[1]) / 2], elbow, [(elbow[0] + wrist[0]) / 2, (elbow[1] + wrist[1]) / 2], wrist];
  const armL = armBone.map(([x, y]) => [2 * X - x, y] as P);

  const lx = [16 + f * 6 + fem * 3, 17 + f * 5, 17 + f * 4, 17 + f * 4, 18 + f * 2];
  const ly = [236, 278, 318, 352, 396];
  const lw = [15 + f * 9 + m * 3 + fem * 3, 11.5 + f * 8 + m * 3.5 + fem * 2, 8 + f * 4 + m, 9 + m * 2.5 + f * 4, 4.5 + f];
  const legR: P[] = lx.map((x, i) => [X + x, ly[i]]);
  const legL: P[] = lx.map((x, i) => [X - x, ly[i]]);

  const sy = 262, sx = lx[1] + (lw[1] * 0.6) + 1, si = lx[1] - lw[1] * 0.85;
  const shortsR: P[] = [[X + hw + 1, 210], [X + hw + 2, 234], [X + sx + 4, sy], [X + si, sy + 2], [X + 2, 248]];
  const shorts = closedPath([...shortsR, ...mirror(shortsR)]);
  const top = fem ? closedPath([[X + tw - 1, 120], [X + cw + 1, 136], [X + (cw + ww) / 2 + 1, 152], [X, 156], [X - (cw + ww) / 2 - 1, 152], [X - cw - 1, 136], [X - tw + 1, 120], [X, 116]]) : undefined;

  const { cx, cy, rx, ry } = head;
  const hair = fem
    ? closedPath([[cx - rx - 3, cy + 2], [cx - rx - 1, cy - ry * 0.7], [cx, cy - ry - 5], [cx + rx + 1, cy - ry * 0.7], [cx + rx + 3, cy + 2], [cx + rx + 5, cy + 32], [cx + rx - 3, cy + 40], [cx + rx - 4, cy + 4], [cx + 6, cy - ry * 0.55], [cx - rx + 4, cy + 4], [cx - rx + 3, cy + 40], [cx - rx - 5, cy + 32]])
    : closedPath([[cx - rx - 1.5, cy - 2], [cx - rx + 1, cy - ry * 0.75], [cx - 6, cy - ry - 4], [cx + 8, cy - ry - 3.5], [cx + rx + 0.5, cy - ry * 0.7], [cx + rx + 1.5, cy - 2], [cx + rx - 2, cy - ry * 0.35], [cx + 6, cy - ry * 0.55], [cx - 4, cy - ry * 0.48], [cx - rx + 2, cy - ry * 0.3]]);

  return {
    head, torso, shorts, top, hair,
    arms: [limb(armBone, aw), limb(armL, aw)],
    hands: [{ cx: wrist[0] + 1, cy: wrist[1] + 9, r: 6 + f * 1.5 }, { cx: 2 * X - wrist[0] - 1, cy: wrist[1] + 9, r: 6 + f * 1.5 }],
    legs: [limb(legR, lw), limb(legL, lw)],
    feet: [{ cx: X + lx[4] + 3, cy: 404 }, { cx: X - lx[4] - 3, cy: 404 }],
    heart: [X + 10, 142], chestW: cw, waistW: ww, shoulderW: sw,
  };
}
