import { useId, useMemo } from 'react';
import type { Rank } from '@/data';
import type { Build, Sex } from '@/engine/physique';
import { figureGeo } from './geometry';

/** Line colour per rank (also used for labels and auras). */
export const RANK_HUE: Record<Rank, string> = {
  E: 'var(--rank-E)', D: 'var(--rank-D)', C: 'var(--rank-C)', B: 'var(--rank-B)', A: 'var(--rank-A)', S: 'var(--rank-S)', N: 'var(--rank-N)', M: 'var(--rank-M)',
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

/**
 * Original hunter figure in figure-drawing style: a faceless mannequin outline with anatomy guide lines.
 * Body fat, muscle and sex change the silhouette and which muscle groups show. No clothing, no hair.
 */
export function HunterFigure({ sex, build, rank, flame = 0, eyes = 0, aura = false, crop = 'full', height = 320, dim, label }: Props) {
  const id = useId().replace(/:/g, '');
  const g = useMemo(() => figureGeo(sex, build), [sex, build]);
  const hue = RANK_HUE[rank];
  const vb = crop === 'portrait' ? '44 6 112 112' : '0 0 200 420';
  const w = crop === 'portrait' ? height : (height * 200) / 420;
  const glow = `url(#glow${id})`;
  const eyePath = `M88 ${g.eyeY} l7 1.2 M112 ${g.eyeY} l-7 1.2`;
  const outline = (paths: string[], sw: number) => (
    <>
      <g fill="none" stroke={hue} strokeWidth={sw + 2.5} opacity={0.25} filter={glow}>{paths.map((d, i) => <path key={i} d={d} />)}</g>
      <g fill={hue} stroke={hue} strokeWidth={sw} strokeLinejoin="round">{paths.map((d, i) => <path key={i} d={d} />)}</g>
      <g fill={`url(#body${id})`}>{paths.map((d, i) => <path key={i} d={d} />)}</g>
    </>
  );
  const lines = (ls: { d: string; o: number }[]) => (
    <g fill="none" stroke={hue} strokeWidth={0.85} strokeLinecap="round">{ls.map((l, i) => <path key={i} d={l.d} opacity={l.o * 0.9} />)}</g>
  );

  return (
    <svg width={w} height={height} viewBox={vb} role="img" aria-label={label ?? `${rank}-Rank hunter`} className={`hfig ${dim ? 'dim' : ''}`}
      style={{ ['--hue' as string]: hue, overflow: crop === 'portrait' ? 'hidden' : 'visible' }}>
      <defs>
        <linearGradient id={`body${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="415">
          <stop offset="0" style={{ stopColor: 'var(--fig-top)' }} />
          <stop offset="1" style={{ stopColor: 'var(--fig-bot)' }} />
        </linearGradient>
        <radialGradient id={`aura${id}`} cx="50%" cy="55%" r="50%">
          <stop offset="0" style={{ stopColor: hue }} stopOpacity=".4" />
          <stop offset=".6" style={{ stopColor: hue }} stopOpacity=".1" />
          <stop offset="1" style={{ stopColor: hue }} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`heart${id}`}>
          <stop offset="0" style={{ stopColor: 'var(--fig-core)' }} />
          <stop offset=".35" style={{ stopColor: 'var(--fig-flame)' }} stopOpacity=".9" />
          <stop offset="1" style={{ stopColor: 'var(--fig-flame)' }} stopOpacity="0" />
        </radialGradient>
        <filter id={`glow${id}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>

      {aura && <ellipse className="hfig-aura" cx={100} cy={210} rx={95} ry={200} fill={`url(#aura${id})`} />}
      {crop === 'full' && <ellipse cx={100} cy={411} rx={44} ry={6} fill={hue} opacity={0.14} />}

      {outline(g.body, 1.6)}
      {lines(g.lines)}
      {outline(g.arms, 1.4)}
      {lines(g.armLines)}

      {/* Faceless head: eyes only appear as glowing slits once the flame is lit. */}
      {eyes > 0 && (
        <>
          <path d={eyePath} stroke="var(--fig-eye-glow)" strokeWidth={2.6} strokeLinecap="round" filter={glow} opacity={0.4 + eyes * 0.6} />
          <path d={eyePath} stroke="var(--fig-eye)" strokeWidth={1.4} strokeLinecap="round" opacity={eyes} />
        </>
      )}

      {flame > 0 && (
        <g className="hfig-flame" transform={`translate(${g.heart[0]} ${g.heart[1]}) scale(${0.35 + flame * 0.75})`}>
          <circle r={18} fill={`url(#heart${id})`} opacity={0.9} />
          <path d="M0 -20 C5 -11 10 -6 8 2 C6 9 -6 9 -8 2 C-10 -6 -3 -10 0 -20Z" fill="var(--fig-flame)" />
          <path d="M0 -10 C3 -5 5 -2 4 2 C3 5 -3 5 -4 2 C-5 -2 -2 -5 0 -10Z" fill="var(--fig-core)" />
        </g>
      )}
    </svg>
  );
}
