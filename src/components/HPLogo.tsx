import { useId } from 'react';

interface Props {
  size?: number;
  /** Extra class on the svg (the intro animates the star through it). */
  className?: string;
  label?: string;
}

/** Hunter Protocol badge v2: steel HP monogram (full H, P bowl, dagger stem) with a star on a dark disc, blue rim and neon ring.
 *  Owner-supplied design, redrawn as vector. Keep in step with public/hp-logo.svg (favicon + app icons: npm run app-icons). */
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
        <radialGradient id={`disc${id}`} cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#132034" />
          <stop offset=".7" stopColor="#090f1a" />
          <stop offset="1" stopColor="#05080e" />
        </radialGradient>
        <linearGradient id={`rim${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b93cf" />
          <stop offset=".5" stopColor="#3468a8" />
          <stop offset="1" stopColor="#173f78" />
        </linearGradient>
        <linearGradient id={`met${id}`} gradientUnits="userSpaceOnUse" x1="50" y1="44" x2="190" y2="214">
          <stop offset="0" stopColor="#f5f8fb" />
          <stop offset=".3" stopColor="#c9d1da" />
          <stop offset=".55" stopColor="#9aa6b3" />
          <stop offset=".8" stopColor="#c2cad3" />
          <stop offset="1" stopColor="#6d7a89" />
        </linearGradient>
        <linearGradient id={`shine${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <filter id={`glow${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`sh${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000" floodOpacity=".75" />
        </filter>
      </defs>
      <circle cx="120" cy="120" r="116" fill={`url(#rim${id})`} />
      <circle cx="120" cy="120" r="106" fill="#05090f" />
      <circle cx="120" cy="120" r="103" fill={`url(#disc${id})`} />
      <circle cx="120" cy="120" r="98" fill="none" stroke="#5fd4ff" strokeWidth="3.5" filter={`url(#glow${id})`} />
      <g fill={`url(#met${id})`} stroke="#0a0f18" strokeWidth="2.4" strokeLinejoin="round" filter={`url(#sh${id})`}>
        <path d="M44 45 L93 45 L84 53 Q81 57 81 64 L81 160 Q81 167 84 171 L93 179 L44 179 L54 171 Q59 167 59 160 L59 64 Q59 57 54 53 Z" />
        <path d="M148 45 L197 45 L189 53 Q186 57 186 64 L186 160 Q186 167 189 171 L197 179 L148 179 L157 171 Q163 167 163 160 L163 64 Q163 57 157 53 Z" />
        <path d="M107 105 L133 105 L133 190 Q133 196 138 199 L146 204 L120 215 L94 204 L102 199 Q107 196 107 190 Z" />
        <path d="M107 132 L107 147 L101 147 Q97 152 98 166 L89 158 Q86 148 88 139 L91 132 Z" />
        <path d="M68 105 L151 105 C186 105 186 157 151 157 L133 157 L133 142 L148 142 C159 142 159 121 148 121 L68 121 Z" />
        <path
          className="hp-flame"
          fill="#eef3f8"
          d="M119.5 44.0 L126.8 64.9 L149.0 65.4 L131.4 78.9 L137.7 100.1 L119.5 87.5 L101.3 100.1 L107.6 78.9 L90.0 65.4 L112.2 64.9 Z"
        />
      </g>
      <g fill="none" stroke={`url(#shine${id})`} strokeWidth="1.2" opacity=".9">
        <path d="M70 60 L70 164 M174.5 60 L174.5 164" />
      </g>
      <path
        d="M119.5 75 L119.5 44.0 M119.5 75 L149.0 65.4 M119.5 75 L137.7 100.1 M119.5 75 L101.3 100.1 M119.5 75 L90.0 65.4"
        stroke="#7d8996"
        strokeWidth=".9"
        opacity=".7"
      />
    </svg>
  );
}
