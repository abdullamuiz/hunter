import { useId, useMemo } from 'react';
import type { Rank } from '@/data';
import type { Build, Sex } from '@/engine/physique';
import { figureGeo } from './geometry';

/** Aura colour per rank (also used for labels). */
export const RANK_HUE: Record<Rank, string> = {
  E: '#8fa6bf', D: '#4ade80', C: '#38bdf8', B: '#a78bfa', A: '#fbbf24', S: '#5ef2ff', N: '#ff6b8b', M: '#e0b3ff',
};

interface Props {
  sex: Sex;
  build: Build;
  rank: Rank;
  /** Heart flame 0 (unlit) … 1 (full). */
  flame?: number;
  /** Eye glow 0 … 1. */
  eyes?: number;
  /** Rank aura behind the figure. */
  aura?: boolean;
  crop?: 'full' | 'portrait';
  height?: number;
  dim?: boolean;
  label?: string;
}

/** Original hunter figure: a holographic silhouette shaped by sex, body fat and muscle. */
export function HunterFigure({ sex, build, rank, flame = 0, eyes = 0, aura = false, crop = 'full', height = 320, dim, label }: Props) {
  const id = useId().replace(/:/g, '');
  const g = useMemo(() => figureGeo(sex, build), [sex, build]);
  const hue = RANK_HUE[rank];
  const { fat: f, muscle: m } = build;
  const vb = crop === 'portrait' ? '44 6 112 112' : '0 0 200 420';
  const w = crop === 'portrait' ? height : (height * 200) / 420;
  const h = g.head;
  const line = (o: number) => ({ stroke: hue, strokeWidth: 1, fill: 'none', opacity: Math.max(0, Math.min(0.85, o)), strokeLinecap: 'round' as const });
  const X = 100;
  const shapes = (
    <>
      {g.legs.map((d, i) => <path key={`l${i}`} d={d} />)}
      {g.feet.map((p, i) => <ellipse key={`f${i}`} cx={p.cx} cy={p.cy} rx={9} ry={5} />)}
      <path d={g.torso} />
      <rect x={X - 9 - f * 4} y={66} width={18 + f * 8} height={20} rx={6} />
      <ellipse cx={h.cx} cy={h.cy} rx={h.rx} ry={h.ry} />
    </>
  );
  const arms = (
    <>
      {g.arms.map((d, i) => <path key={`a${i}`} d={d} />)}
      {g.hands.map((p, i) => <circle key={`h${i}`} cx={p.cx} cy={p.cy} r={p.r} />)}
    </>
  );

  return (
    <svg width={w} height={height} viewBox={vb} role="img" aria-label={label ?? `${rank}-Rank hunter`} className={`hfig ${dim ? 'dim' : ''}`} style={{ ['--hue' as string]: hue, overflow: crop === 'portrait' ? 'hidden' : 'visible' }}>
      <defs>
        <linearGradient id={`body${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14305a" />
          <stop offset=".5" stopColor="#0b1d3d" />
          <stop offset="1" stopColor="#071228" />
        </linearGradient>
        <radialGradient id={`aura${id}`} cx="50%" cy="55%" r="50%">
          <stop offset="0" stopColor={hue} stopOpacity=".45" />
          <stop offset=".6" stopColor={hue} stopOpacity=".12" />
          <stop offset="1" stopColor={hue} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`heart${id}`}>
          <stop offset="0" stopColor="#e9fdff" />
          <stop offset=".35" stopColor="#5ef2ff" stopOpacity=".9" />
          <stop offset="1" stopColor="#14b8c8" stopOpacity="0" />
        </radialGradient>
        <pattern id={`scan${id}`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="1" fill={hue} opacity=".08" />
        </pattern>
        <clipPath id={`clip${id}`}>{shapes}{arms}</clipPath>
        <filter id={`glow${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {aura && <ellipse className="hfig-aura" cx={X} cy={210} rx={95} ry={200} fill={`url(#aura${id})`} />}
      {crop === 'full' && <ellipse cx={X} cy={408} rx={46} ry={7} fill={hue} opacity={0.18} />}

      {/* Outline: stroke every part, then fill on top, so only the outer silhouette shows. */}
      <g stroke={hue} strokeWidth={3.2} fill={hue} filter={`url(#glow${id})`} opacity={0.9}>{shapes}</g>
      <g fill={`url(#body${id})`}>{shapes}</g>
      <rect x="0" y="0" width="200" height="420" fill={`url(#scan${id})`} clipPath={`url(#clip${id})`} />

      {/* Clothing */}
      <path d={g.shorts} fill="#0a1630" stroke={hue} strokeWidth={0.9} strokeOpacity={0.7} />
      <path d={`M${X - 28 - f * 12} 214 H${X + 28 + f * 12}`} stroke={hue} strokeWidth={1.4} opacity={0.8} />
      {g.top && <path d={g.top} fill="#0a1630" stroke={hue} strokeWidth={0.9} strokeOpacity={0.7} />}

      {/* Muscle and body detail, faded in by build */}
      <path d={`M${X - 14} 92 Q${X - 30} 96 ${X - g.shoulderW + 8} 100 M${X + 14} 92 Q${X + 30} 96 ${X + g.shoulderW - 8} 100`} {...line(0.55 - f * 0.6)} />
      {!g.top && <path d={`M${X} 120 V152 M${X - 3} 148 Q${X - g.chestW * 0.55} 152 ${X - g.chestW + 6} 132 M${X + 3} 148 Q${X + g.chestW * 0.55} 152 ${X + g.chestW - 6} 132`} {...line((m - 0.3) * 1.3 - f * 0.4)} />}
      <path d={`M${X} 158 V206 M${X - 11} 166 H${X + 11} M${X - 11} 180 H${X + 11} M${X - 10} 194 H${X + 10} M${X - 12} 160 V200 M${X + 12} 160 V200`} {...line((0.4 - f) * 2.2 * m)} />
      <path d={`M${X - g.waistW * 0.6} 168 Q${X - g.waistW * 0.75} 200 ${X - 6} 214 M${X + g.waistW * 0.6} 168 Q${X + g.waistW * 0.75} 200 ${X + 6} 214`} {...line((m - 0.45) * 1.4 - f)} />
      <path d={`M${X - g.waistW * 0.85} 196 Q${X} ${214 + f * 6} ${X + g.waistW * 0.85} 196`} {...line((f - 0.45) * 1.6)} />
      <circle cx={X} cy={190} r={1.4} fill={hue} opacity={f > 0.4 ? 0.5 : 0.25} />
      <path d={`M${X - 22 - f * 5} 285 Q${X - 18} 300 ${X - 16 - f * 4} 312 M${X + 22 + f * 5} 285 Q${X + 18} 300 ${X + 16 + f * 4} 312`} {...line((m - 0.5) * 1.6 - f)} />

      {/* Arms in front of the body, each with its own outline */}
      <g stroke={hue} strokeWidth={2.4} fill={hue} filter={`url(#glow${id})`} opacity={0.9}>{arms}</g>
      <g fill={`url(#body${id})`}>{arms}</g>

      {/* Hair, face */}
      <path d={g.hair} fill="#081226" stroke={hue} strokeWidth={0.9} strokeOpacity={0.8} />
      {f > 0.55 && <path d={`M${h.cx - 9} ${h.cy + h.ry - 2} Q${h.cx} ${h.cy + h.ry + 4} ${h.cx + 9} ${h.cy + h.ry - 2}`} {...line((f - 0.55) * 2)} />}
      <g filter={eyes > 0 ? `url(#glow${id})` : undefined}>
        <path d={`M${h.cx - 11} ${h.cy + 1} l7 1 M${h.cx + 11} ${h.cy + 1} l-7 1`} stroke={eyes > 0 ? '#c9fbff' : '#7fa4c8'} strokeWidth={eyes > 0 ? 2.2 : 1.6} strokeLinecap="round" opacity={0.6 + eyes * 0.4} />
        {eyes > 0 && <ellipse cx={h.cx} cy={h.cy + 2} rx={16} ry={4} fill="#5ef2ff" opacity={eyes * 0.35} />}
      </g>

      {/* Heart flame */}
      {flame > 0 && (
        <g className="hfig-flame" transform={`translate(${g.heart[0]} ${g.heart[1]}) scale(${0.35 + flame * 0.75})`}>
          <circle r={18} fill={`url(#heart${id})`} opacity={0.9} />
          <path d="M0 -20 C5 -11 10 -6 8 2 C6 9 -6 9 -8 2 C-10 -6 -3 -10 0 -20Z" fill="#5ef2ff" filter={`url(#glow${id})`} />
          <path d="M0 -10 C3 -5 5 -2 4 2 C3 5 -3 5 -4 2 C-5 -2 -2 -5 0 -10Z" fill="#effeff" />
        </g>
      )}
    </svg>
  );
}
