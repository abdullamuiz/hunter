/** @type {import('tailwindcss').Config} */
const v = (n) => `var(--${n})`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), 'bg-2': v('bg-2'), card: v('card'), 'card-2': v('card-2'), 'card-3': v('card-3'),
        border: v('border'), 'border-glow': v('border-glow'), cream: v('cream'), 'hi-teal': v('hi-teal'),
        hud: { border: v('hud-border'), glow: v('hud-glow'), inner: v('hud-inner'), acc: v('hud-acc') },
        ice: v('ice'), gold: v('gold'), violet: v('violet'), teal: v('teal'), red: v('red'), sky: v('hud-inner'),
        text: v('text'), muted: v('muted'), dim: v('dim'),
        pen: { border: v('pen-border'), bg: v('pen-bg'), text: v('pen-text') },
      },
      borderRadius: { xs: v('r-xs'), sm: v('r-sm'), md: v('r-md'), hud: v('r-hud'), lg: v('r-lg'), pill: v('r-pill') },
      fontFamily: {
        display: ['Michroma', 'system-ui', 'sans-serif'],
        body: ['"Manrope Variable"', 'Manrope', 'system-ui', 'sans-serif'],
        mono: ['"Share Tech Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
