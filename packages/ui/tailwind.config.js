/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    '../../apps/desktop/src/**/*.{js,ts,jsx,tsx}',
    '../../apps/desktop/index.html',
    '../../apps/mobile/src/**/*.{js,ts,jsx,tsx}',
    '../../apps/web/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        volt: {
          50: '#f9ffe5',
          100: '#f1ffc7',
          200: '#e5ff94',
          300: '#d7ff56',
          400: '#D4FF00', // Voltzity Electric Volt
          500: '#b8e600',
          600: '#91b800',
          700: '#6d8a00',
          800: '#4b5e00',
          900: '#2b3600',
        },
        obsidian: {
          800: '#14181d',
          900: '#0c0e12',
          950: '#06080a',
        },
      },
      backdropBlur: {
        xs: '2px',
        glass: '16px',
        deep: '24px',
      },
      boxShadow: {
        specular: '0 1px 0 0 rgba(255, 255, 255, 0.15) inset, 0 10px 30px -10px rgba(0, 0, 0, 0.5)',
        'specular-light': '0 1px 0 0 rgba(255, 255, 255, 0.8) inset, 0 10px 30px -10px rgba(0, 0, 0, 0.08)',
        volt: '0 0 20px rgba(212, 255, 0, 0.35)',
      },
    },
  },
  plugins: [],
};
