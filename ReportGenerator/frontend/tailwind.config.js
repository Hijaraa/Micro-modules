/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        marine: {
          50: '#e6f2ff',
          100: '#b3d9ff',
          200: '#80bfff',
          300: '#4da6ff',
          400: '#1a8cff',
          500: '#0066cc', // Primary marine blue
          600: '#0052a3',
          700: '#003d7a',
          800: '#002952',
          900: '#001429', // Deep navy
        },
        navy: {
          50: '#e6e9f0',
          100: '#b3bdd0',
          200: '#8091b0',
          300: '#4d6590',
          400: '#1a3970',
          500: '#001f54', // Primary navy
          600: '#001942',
          700: '#001330',
          800: '#000d1e',
          900: '#00070c',
        },
        cyan: {
          50: '#e0f7fa',
          100: '#b2ebf2',
          200: '#80deea',
          300: '#4dd0e1',
          400: '#26c6da',
          500: '#00bcd4', // Primary cyan
          600: '#00acc1',
          700: '#0097a7',
          800: '#00838f',
          900: '#006064',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}


