import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F2F5F7',
        ink: '#14202B',
        muted: '#5B6B79',
        line: '#D3DAE0',
        brand: { DEFAULT: '#0F6B6B', dark: '#0A5252' },
        danger: '#B3261E',
        primary: 'var(--color-primary)',
        'primary-hover': 'var(--color-primary-hover)',
        navy: 'var(--color-navy)',
        page: 'var(--color-page)',
        surface: 'var(--color-surface)',
        'soft-blue': 'var(--color-soft-blue)',
        border: 'var(--color-border)',
        'theme-muted': 'var(--color-muted)',
      },
      borderRadius: {
        card: '1.5rem',
        input: '0.75rem',
        button: '0.75rem',
      },
      fontFamily: { sans: ['var(--font-plex)', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
export default config;
