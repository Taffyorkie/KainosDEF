import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        kainos: {
          navy: '#1A1A2E',
          red: '#E63946',
          coral: '#FF6B6B',
          'light-grey': '#F5F5F5',
          'mid-grey': '#9E9E9E',
          dark: '#212121',
          white: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      fontSize: {
        'def-xs':   ['0.75rem',  { lineHeight: '1.4' }],
        'def-sm':   ['0.875rem', { lineHeight: '1.4' }],
        'def-base': ['1rem',     { lineHeight: '1.5' }],
        'def-lg':   ['1.125rem', { lineHeight: '1.4' }],
        'def-xl':   ['1.25rem',  { lineHeight: '1.4' }],
        'def-2xl':  ['1.5rem',   { lineHeight: '1.3' }],
        'def-3xl':  ['2rem',     { lineHeight: '1.25' }],
      },
    },
  },
  plugins: [],
} satisfies Config;
