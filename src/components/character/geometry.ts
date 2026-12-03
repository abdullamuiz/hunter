import type { Build, Sex } from '@/engine/physique';

type P = [number, number];
const X = 100;
const n1 = (v: number) => v.toFixed(1);
const fmt = (p: P) => `${n1(p[0])} ${n1(p[1])}`;

/** Closed smooth path through points (Catmull-Rom → cubic Bézier). */
export function closedPath(pts: P[]): string {
  const n = pts.length;
  let d = `M${fmt(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += ` C${fmt([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${fmt([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${fmt(p2)}`;
  }
  return d + 'Z';
}

/** Outline of a limb along a bone polyline with a half-width at each joint. */
function limb(bone: P[], w: number[]): string {
  const out: P[] = [], inn: P[] = [];
  bone.forEach((p, i) => {
    const a = bone[Math.max(0, i - 1)], b = bone[Math.min(bone.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    out.push([p[0] - (dy / len) * w[i], p[1] + (dx / len) * w[i]]);
    inn.push([p[0] + (dy / len) * w[i], p[1] - (dx / len) * w[i]]);
  });
  return closedPath([...out, ...inn.reverse()]);
}

const mirror = (pts: P[]): P[] => pts.map(([x, y]) => [2 * X - x, y] as P).reverse();
const mx = (d: string) => d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, x, y) => `${n1(2 * X - Number(x))} ${y}`);
/** A detail line on the right side plus its mirror on the left. */
const both = (d: string) => `${d} ${mx(d)}`;

/** One anatomy guide line: path + opacity 0..1 (already weighted by build). */
export interface Line { d: string; o: number }

export interface FigureGeo {
  head: string; body: string[]; arms: string[]; lines: Line[]; armLines: Line[];
  heart: P; eyeY: number;
}

const cl = (x: number) => Math.max(0, Math.min(1, x));

/**
 * The hunter as a faceless figure-drawing mannequin: outer silhouette plus anatomy guide lines.
 * fat widens and softens the body; muscle broadens shoulders and reveals muscle groups.
 * Proportions follow the classic ~8-head figure (head 27–73, crotch ~242, knee ~318, sole ~410).
 */
export function figureGeo(sex: Sex, b: Build): FigureGeo {
  const f = b.fat, m = b.muscle, fem = sex === 'female' ? 1 : 0, fp = Math.max(0, f);
  // Head: egg shape, wider at the cranium, tapering to the chin.
  const hy = 50, hw0 = 17.5 + f * 3.5 - fem * 1.2, hh = 23 + fp * 1.5 - fem;
  const head = closedPath([
    [X, hy - hh], [X + hw0 * 0.8, hy - hh * 0.75], [X + hw0, hy - hh * 0.15], [X + hw0 * (0.9 + fp * 0.12), hy + hh * 0.38],
    [X + hw0 * (0.55 + fp * 0.25), hy + hh * 0.8], [X, hy + hh], [X - hw0 * (0.55 + fp * 0.25), hy + hh * 0.8],
    [X - hw0 * (0.9 + fp * 0.12), hy + hh * 0.38], [X - hw0, hy - hh * 0.15], [X - hw0 * 0.8, hy - hh * 0.75],
  ]);

  const nw = 7 + f * 4.5 + m * 3 - fem * 1.8;
  const sw = 37 + m * 11 + f * 5 - fem * 8;
  const tw = 31 + m * 6 + f * 9 - fem * 6;
  const cw = 31 + m * 7 + f * 11 - fem * 3.5;
  const ww = 23 + f * 24 - m * 1.5 - fem * 4.5;
  const bw = ww + fp * 6 + fem * 1;
  const hw = 30 + f * 12 + fem * 9;
  const torsoR: P[] = [
    [X + nw, 78], [X + nw + (sw - nw) * 0.5, 87 - m * 3], [X + sw - 3, 94], [X + sw + 1, 104],
    [X + tw, 122], [X + cw, 136], [X + (cw + ww) / 2, 154], [X + ww, 170], [X + bw, 190], [X + hw, 212], [X + hw - 1.5, 232], [X + 2.5, 243],
  ];
  const torso = closedPath([...torsoR, ...mirror(torsoR)]);

  // Arms hang further out as the body gets wider.
  const sj: P = [X + sw - 5, 103];
  const el: P = [X + Math.max(sw + 3 + fp * 9, (cw + ww) / 2 + 12 + fem * 2), 168];
  const wr: P = [X + Math.max(sw + 6 + fp * 13, hw + 10 + fem * 2), 224];
  const aw = [9 + m * 5.5 + fp * 4 - fem * 2.5, 7.5 + m * 4.5 + fp * 5 - fem * 2, 5.2 + fp * 3 + m * 1.2, 6 + m * 2.8 + fp * 3 - fem * 1.2, 3.8 + fp];
  const mid = (a: P, c: P, t: number): P => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
  const armBone: P[] = [sj, mid(sj, el, 0.45), el, mid(el, wr, 0.45), wr];
  // Hand: palm, fingers together, thumb on the body side.
  const hand = (s: 1 | -1): string => {
    const x = X + s * (wr[0] - X) + s * 1.5, y = wr[1], k = 1 + fp * 0.2;
    return closedPath([[x - s * 4.5 * k, y - 1], [x + s * 4.8 * k, y - 1], [x + s * 7 * k, y + 11], [x + s * 6 * k, y + 22], [x + s * 2, y + 28], [x - s * 2.5, y + 27],
      [x - s * 5 * k, y + 20], [x - s * 6 * k, y + 12], [x - s * 10 * k, y + 15], [x - s * 10.5 * k, y + 11], [x - s * 7 * k, y + 5]]);
  };
  const armR = limb(armBone, aw), armL = limb(armBone.map(([x, y]) => [2 * X - x, y] as P), aw);

  const lx = [14 + f * 6 + fem * 3.5, 13 + f * 5 + fem, 12.5 + f * 4, 13.5 + f * 4, 14.5 + f * 2];
  const ly = [236, 278, 318, 352, 396];
  const lw = [15.5 + f * 9 + m * 3 + fem * 3.5, 12.5 + f * 8 + m * 3.5 + fem * 2.5, 7.5 + fp * 4 + m, 8.5 + m * 2.5 + f * 4, 4.2 + fp];
  const leg = (s: 1 | -1) => limb(lx.map((x, i) => [X + s * x, ly[i]] as P), lw);
  const foot = (s: 1 | -1) => {
    const x = X + s * lx[4];
    return closedPath([[x - 4.5, 396], [x + 4.5, 396], [x + s * 6 + (s > 0 ? 3 : -3), 404], [x + s * 4, 411], [x + s * 1, 413], [x - s * 4, 411], [x - s * 6.5, 405]].map(([a, c]) => [a, c] as P));
  };

  // ── Anatomy guide lines (right side; `both` mirrors them) ──
  const lean = cl(1 - f * 1.8), defn = cl((m - 0.25) * 1.4) * lean * (fem ? 0.55 : 1);
  const L: Line[] = [
    // Head construction guides: centre line, brow line, eye line (curved = 3D)
    { d: `M${X} ${hy - hh} Q${X + 2} ${hy} ${X} ${hy + hh}`, o: 0.28 },
    { d: `M${X - hw0} ${hy - 3} Q${X} ${hy + 2} ${X + hw0} ${hy - 3}`, o: 0.3 },
    { d: `M${X - hw0 * 0.9} ${hy + 8} Q${X} ${hy + 12} ${X + hw0 * 0.9} ${hy + 8}`, o: 0.18 },
    // Neck muscles to the sternal notch, collarbones
    { d: both(`M${X + nw - 1} 70 L${X + 3} 88`), o: 0.45 },
    { d: both(`M${X + 3} 89 Q${X + 14} 85 ${X + sw - 8} 92`), o: 0.55 - fp * 0.4 },
    // Sternum / centre line of the torso
    { d: `M${X} 92 L${X} ${fem ? 118 : 130}`, o: 0.35 },
  ];
  if (fem) {
    // Bust: soft under-curves, no detail
    const r = 10 + fp * 6;
    L.push({ d: both(`M${X + 3} ${122 + fp * 4} Q${X + cw * 0.45} ${134 + r * 0.6} ${X + cw - 3} ${118 + fp * 3}`), o: 0.6 });
    L.push({ d: both(`M${X + cw - 6} 106 Q${X + cw - 2} 114 ${X + cw - 3} ${118 + fp * 3}`), o: 0.35 });
  } else {
    // Pecs: lower edge and the fold into the shoulder (shape grows with muscle, droops with fat)
    L.push({ d: both(`M${X + 1} ${128 + fp * 6} Q${X + cw * 0.55} ${140 + fp * 8} ${X + cw - 4} ${118 + fp * 4}`), o: 0.35 + m * 0.45 });
    L.push({ d: both(`M${X + cw - 4} ${118 + fp * 4} Q${X + cw - 3} 104 ${X + sw - 9} 99`), o: 0.2 + m * 0.5 });
  }
  L.push(
    // Ribcage edge and serratus (lean)
    { d: both(`M${X + 4} 140 Q${X + cw * 0.6} 150 ${X + (cw + ww) / 2 - 2} 160`), o: 0.3 * lean },
    { d: both(`M${X + tw - 4} 132 L${X + tw + 2} 136 M${X + tw - 3} 140 L${X + tw + 3} 144 M${X + tw - 3} 148 L${X + tw + 2} 151`), o: (m - 0.5) * 1.6 * lean },
    // Abs: linea alba, rectus edges, three tendon lines
    { d: `M${X} 140 L${X} 200`, o: 0.18 + defn * 0.5 },
    { d: both(`M${X + 2} 158 Q${X + ww * 0.25} 156 ${X + ww * 0.45} 159 M${X + 2} 172 Q${X + ww * 0.25} 170 ${X + ww * 0.45} 173 M${X + 2} 186 Q${X + ww * 0.25} 184 ${X + ww * 0.42} 187`), o: defn * 0.9 },
    { d: both(`M${X + ww * 0.42} 146 Q${X + ww * 0.58} 178 ${X + ww * 0.4} 208`), o: defn * 0.8 },
    // Obliques / V-line from hip to pubis (lean, muscular)
    { d: both(`M${X + ww * 0.8} 184 Q${X + ww * 0.55} 214 ${X + 6} 234`), o: cl((m - 0.35) * 1.6) * lean },
    // Navel
    { d: `M${X} ${193 + fp * 4} q1.5 2.5 0 5 q-1.5 -2.5 0 -5`, o: 0.6 },
    // Soft belly, love handles, chest fold (fat)
    { d: `M${X - bw * 0.85} ${184 + fp * 2} Q${X} ${212 + fp * 10} ${X + bw * 0.85} ${184 + fp * 2}`, o: (fp - 0.3) * 1.8 },
    { d: both(`M${X + ww - 5} 174 Q${X + bw + 1} 192 ${X + hw - 5} 206`), o: (fp - 0.4) * 1.6 },
    { d: `M${X - cw * 0.85} ${146 + fp * 4} Q${X} ${150 + fp * 6} ${X + cw * 0.85} ${146 + fp * 4}`, o: (fp - 0.5) * 1.4 },
    // Waist line and the brief line that closes the pelvis (replaces clothing)
    { d: `M${X - hw + 4} 212 Q${X} ${217 + fp * 4} ${X + hw - 4} 212`, o: 0.22 },
    { d: both(`M${X + hw - 2} 214 Q${X + hw * 0.4} 226 ${X + 1} 243`), o: 0.5 },
    // Knees, quads, inner calf, shin
    ...[1, -1].map((s) => ({ d: `M${X + s * lx[2] - 5 - fp * 2} 316 a${5 + fp * 2} 7 0 1 0 ${10 + fp * 4} 0 a${5 + fp * 2} 7 0 1 0 ${-10 - fp * 4} 0`, o: 0.45 - fp * 0.2 })),
    { d: both(`M${X + lx[0] + lw[0] * 0.55} 246 Q${X + lx[1] + lw[1] * 0.75} 282 ${X + lx[2] + 6} 310`), o: 0.2 + cl(m - f) * 0.6 },
    { d: both(`M${X + lx[1] - lw[1] * 0.2} 282 Q${X + lx[2] - 9} 300 ${X + lx[2] - 5} 312`), o: cl((m - 0.3) * 1.3) * lean },
    { d: both(`M${X + lx[0] - 2} 252 Q${X + lx[1] - 2} 278 ${X + lx[2] - 4} 306`), o: 0.18 * (1 - fp) },
    { d: both(`M${X + lx[3] - lw[3] * 0.65} 332 Q${X + lx[3] - lw[3] * 1.05} 352 ${X + lx[4] - 3} 382`), o: 0.3 + m * 0.3 },
    { d: both(`M${X + lx[2] + 1} 330 Q${X + lx[3] + 2} 356 ${X + lx[4] + 1} 390`), o: 0.2 },
    // Double chin (fat)
    { d: `M${X - 9} ${hy + hh - 1} Q${X} ${hy + hh + 6} ${X + 9} ${hy + hh - 1}`, o: (fp - 0.55) * 2 },
  );

  // Lines drawn on top of the arms: deltoid cap, biceps, elbow, wrist.
  const armLines: Line[] = [1, -1].flatMap((s) => {
    const p = (q: P): P => [X + s * (q[0] - X), q[1]];
    const [a, bm, e, , w] = armBone.map(p);
    const inner = s * -1;
    return [
      { d: `M${n1(a[0] + inner * aw[0] * 0.9)} ${n1(a[1] - 5)} Q${n1(a[0] + inner * aw[0] * 0.5)} ${n1(a[1] + 16)} ${n1(a[0] + s * aw[0] * 0.3)} ${n1(a[1] + 28)}`, o: 0.25 + m * 0.55 },
      { d: `M${n1(bm[0] + inner * aw[1] * 0.35)} ${n1(bm[1] - 12)} Q${n1(bm[0] + inner * aw[1] * 0.75)} ${n1(bm[1] + 2)} ${n1(e[0] + inner * 2)} ${n1(e[1] - 6)}`, o: cl((m - 0.3) * 1.5) * lean },
      { d: `M${n1(e[0] - 3)} ${n1(e[1])} q3 2.5 6 0`, o: 0.35 },
      { d: `M${n1(w[0] - aw[4] - 0.5)} ${n1(w[1] - 2)} Q${n1(w[0])} ${n1(w[1] + 0.5)} ${n1(w[0] + aw[4] + 0.5)} ${n1(w[1] - 2)}`, o: 0.4 },
    ];
  });

  return {
    head,
    body: [leg(1), leg(-1), foot(1), foot(-1), torso, `M${X - nw} 64 L${X + nw} 64 L${X + nw} 84 L${X - nw} 84Z`, head],
    arms: [armR, armL, hand(1), hand(-1)],
    lines: L.map((l) => ({ d: l.d, o: cl(l.o) })).filter((l) => l.o > 0.02),
    armLines: armLines.map((l) => ({ d: l.d, o: cl(l.o) })).filter((l) => l.o > 0.02),
    heart: [X + 10, 142], eyeY: hy + 2,
  };
}
