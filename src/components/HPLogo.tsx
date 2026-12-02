import { useId } from 'react';

interface Props {
  size?: number;
  /** Extra class on the svg (the intro animates the star through it). */
  className?: string;
  label?: string;
}

/** Hunter Protocol badge: brushed-steel HP monogram with a compass star on a glowing blue disc (owner-supplied design, redrawn as vector). */
export function HPLogo({ size = 96, className, label }: Props) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 240 240"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <radialGradient id={`disc${id}`} cx="50%" cy="42%" r="60%">
          <stop offset="0" stopColor="#4aa8e8" />
          <stop offset=".55" stopColor="#2273c4" />
          <stop offset="1" stopColor="#123f86" />
        </radialGradient>
        <linearGradient id={`rim${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5fb4ff" />
          <stop offset=".5" stopColor="#1b5fb3" />
          <stop offset="1" stopColor="#0a2b63" />
        </linearGradient>
        <linearGradient id={`met${id}`} gradientUnits="userSpaceOnUse" x1="60" y1="50" x2="180" y2="200">
          <stop offset="0" stopColor="#f4f8fc" />
          <stop offset=".35" stopColor="#c3ced9" />
          <stop offset=".6" stopColor="#8d9bab" />
          <stop offset="1" stopColor="#5a6879" />
        </linearGradient>
        <filter id={`ring${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`sh${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="1.5" dy="2.5" stdDeviation="2" floodColor="#06183a" floodOpacity=".7" />
        </filter>
      </defs>
      <circle cx="120" cy="120" r="114" fill={`url(#rim${id})`} />
      <circle cx="120" cy="120" r="104" fill={`url(#disc${id})`} />
      <circle cx="120" cy="120" r="94" fill="none" stroke="#8fe3ff" strokeWidth="4" filter={`url(#ring${id})`} />
      <g fill={`url(#met${id})`} stroke="#33475e" strokeWidth="1.2" strokeLinejoin="round" filter={`url(#sh${id})`}>
        {/* H left stem with flared serifs */}
        <path d="M58 54 L106 54 L98 62 L91 65 L91 170 L98 175 L108 184 L52 184 L62 175 L69 170 L69 65 L62 62 Z" />
        {/* H right stem (top half) */}
        <path d="M140 54 L188 54 L180 62 L172 65 L172 108 L150 108 L150 65 L144 62 Z" />
        {/* P top bar + bowl (acts as the H crossbar) */}
        <path d="M91 104 L156 104 C190 104 194 156 156 156 L128 156 L128 142 L152 142 C172 142 172 118 152 118 L128 118 L128 122 L112 122 L112 118 L91 118 Z" />
        {/* P stem down the centre with a pointed foot */}
        <path d="M112 104 L128 104 L128 186 L136 192 L120 204 L104 192 L112 186 Z" />
        {/* left arm with flared tip */}
        <path d="M91 132 L112 132 L112 145 L100 145 L93 156 L91 150 Z" />
        {/* compass star above the bar */}
        <path
          className="hp-flame"
          d="M120 32 L127 76 L156 64 L133 87 L156 102 L125 96 L120 104 L115 96 L84 102 L107 87 L84 64 L113 76 Z"
        />
      </g>
      <path d="M120 32 L120 104 M84 64 L156 102 M156 64 L84 102" stroke="#5a6879" strokeWidth=".8" opacity=".6" />
    </svg>
  );
}
