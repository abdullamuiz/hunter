import { useId } from 'react';

/** Original crescent-and-wave emblem (no franchise art). */
export function Emblem({ size = 28, gold = false }: { size?: number; gold?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id={`eg${id}`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={gold ? '#ffe08a' : '#6fe0ff'} />
          <stop offset="1" stopColor={gold ? '#f2b92c' : '#a084ff'} />
        </linearGradient>
      </defs>
      <path d="M30 8a16 16 0 1 0 10 28A13 13 0 1 1 30 8z" fill={`url(#eg${id})`} />
      <path d="M8 33c4-3 8-3 12 0s8 3 12 0 8-3 9-1" stroke="#f7c948" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}
