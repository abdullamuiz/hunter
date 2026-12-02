import { useId } from 'react';

interface Props {
  size?: number;
  /** Draw the dark rounded tile behind the mark (app icon look). */
  tile?: boolean;
  /** Extra class on the svg (used by the intro to animate the flame). */
  className?: string;
  label?: string;
}

/** Original HP monogram for Hunter Protocol: blade-tipped H, P bowl, tide crossbar, heart flame, pointed-arch frame. */
export function HPLogo({ size = 96, tile = false, className, label }: Props) {
  const id = useId().replace(/:/g, '');
  const st = `url(#hpst${id})`;
  return (
    <svg width={size} height={size} viewBox="0 0 240 240" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <linearGradient id={`hpst${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="220">
          <stop offset="0" stopColor="#d6fbff" />
          <stop offset=".45" stopColor="#2ee6d6" />
          <stop offset="1" stopColor="#0a9cc4" />
        </linearGradient>
        <radialGradient id={`hpfl${id}`} cx="50%" cy="70%" r="62%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".35" stopColor="#8ff8ef" />
          <stop offset=".8" stopColor="#18cbd8" />
          <stop offset="1" stopColor="#0a8fb0" />
        </radialGradient>
        <filter id={`hpgl${id}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4.5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {tile && <rect width="240" height="240" rx="54" fill="#050c1a" />}
      <g filter={`url(#hpgl${id})`} className="hp-mark">
        <path d="M120 18 C160 36 194 64 196 112 L196 158 C196 188 162 208 120 224 C78 208 44 188 44 158 L44 112 C46 64 80 36 120 18 Z" fill="none" stroke={st} strokeWidth="4.5" strokeLinejoin="round" />
        <path d="M120 32 C154 48 182 72 184 114 L184 156 C184 180 156 196 120 210 C84 196 56 180 56 156 L56 114 C58 72 86 48 120 32 Z" fill="none" stroke={st} strokeWidth="1.5" opacity=".5" />
        <path d="M84 46 L93 66 L93 186 Q93 194 85.5 194 L82.5 194 Q75 194 75 186 L75 66 Z" fill={st} stroke={st} strokeWidth="3" strokeLinejoin="round" />
        <path d="M150 46 L159 66 L159 186 Q159 194 151.5 194 L148.5 194 Q141 194 141 186 L141 66 Z" fill={st} stroke={st} strokeWidth="3" strokeLinejoin="round" />
        <path d="M159 70 C186 70 192 122 159 124" fill="none" stroke={st} strokeWidth="13" strokeLinecap="round" />
        <path d="M92 142 q12.5 -13 25 0 t24 0" fill="none" stroke={st} strokeWidth="11" strokeLinecap="round" />
      </g>
      <path className="hp-flame" filter={`url(#hpgl${id})`} fill={`url(#hpfl${id})`}
        d="M117 64 C130 82 135 98 131 111 C127 124 107 124 103 111 C99 99 107 88 112 84 C111 92 114 97 118 96 C122 89 120 77 117 64 Z" />
    </svg>
  );
}
