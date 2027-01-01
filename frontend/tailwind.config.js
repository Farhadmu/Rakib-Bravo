/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--rgb-canvas) / <alpha-value>)',
        surface: 'rgb(var(--rgb-surface) / <alpha-value>)',
        elevated: 'rgb(var(--rgb-elevated) / <alpha-value>)',
        forest: {
          DEFAULT: 'rgb(var(--rgb-forest) / <alpha-value>)',
          soft: 'var(--bg-forest-soft)',
        },
        ink: {
          DEFAULT: 'rgb(var(--rgb-ink) / <alpha-value>)',
          secondary: 'rgb(var(--rgb-ink-secondary) / <alpha-value>)',
          muted: 'rgb(var(--rgb-ink-muted) / <alpha-value>)',
        },
        line: {
          DEFAULT: 'var(--border-line)',
          strong: 'var(--border-strong)',
        },
        accent: {
          gold: 'rgb(var(--rgb-gold) / <alpha-value>)',
          goldBg: 'rgb(var(--rgb-gold-bg) / <alpha-value>)',
          goldInk: 'rgb(var(--rgb-gold-ink) / <alpha-value>)',
          crimson: 'rgb(var(--rgb-crimson) / <alpha-value>)',
          emerald: 'rgb(var(--rgb-emerald) / <alpha-value>)',
        },
        crest: {
          bg: 'var(--bg-canvas)',
          surface: 'var(--bg-surface)',
          card: 'var(--bg-elevated)',
          shield: 'var(--bg-forest)',
          border: 'var(--border-line)',
          gold: 'var(--accent-gold)',
          crimson: 'var(--accent-crimson)',
          ivory: 'var(--text-ink)',
          muted: 'var(--text-muted)',
        },
        navy: {
          950: '#070E0A',
          900: '#0D1B14',
          800: '#13261D',
          700: '#1B3A2A',
          600: '#27543D',
        },
        gold: {
          400: '#E0BE6B',
          500: '#D4AD52',
          600: '#B08932',
          700: '#8A6920',
        },
        defense: {
          army: '#143A26',
          navy: '#173A54',
          airforce: '#28527A',
          crimson: '#B52B27',
          success: '#177848',
          bgLight: '#F6F4EE',
        }
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'var(--font-bangla)', 'sans-serif'],
        bengali: ['var(--font-bangla)', 'sans-serif'],
        military: ['var(--font-display)', 'var(--font-bangla)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
