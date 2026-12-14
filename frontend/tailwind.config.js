/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Luxury Obsidian-Navy Dark System with IMMAPA Identity
        canvas: '#040814',
        surface: '#0A1226',
        brand: '#0D3E7C',
        'brand-hover': '#1579E6',
        accent: '#D4193C',
        'accent-soft': '#FF6B7A',
        ink: '#EAF2FF',
        muted: '#8FA5C4',

        // Official IMMAPA Blue Ramp
        navy: {
          950: '#040814',
          900: '#0A1F44',
          800: '#0D3E7C',
          600: '#1579E6',
          400: '#5BAFF9',
          200: '#B9DEFF',
          50: '#EAF6FF',
        },

        // Official IMMAPA Maroon / Crimson Ramp
        maroon: {
          950: '#2B010B',
          800: '#540012',
          700: '#8F001A',
          500: '#D4193C',
          300: '#FF6B7A',
          50: '#FFE7EA',
        },
      },
      fontFamily: {
        head: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        body: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        soft: '0 14px 36px -14px rgba(0,0,0,0.72), 0 0 28px -14px rgba(21,121,230,0.35), inset 0 1px 0 rgba(255,255,255,0.12)',
        elevated:
          '0 22px 52px -12px rgba(0,0,0,0.85), 0 0 38px -10px rgba(21,121,230,0.28), inset 0 1px 0 rgba(255,255,255,0.18)',
        glass:
          'inset 0 1px 0 rgba(255,255,255,0.16), 0 20px 50px -15px rgba(0,0,0,0.75)',
        crimson: '0 0 26px -4px rgba(212,25,60,0.65)',
        blueglow: '0 0 26px -4px rgba(21,121,230,0.6)',
      },
    },
  },
  plugins: [],
}
