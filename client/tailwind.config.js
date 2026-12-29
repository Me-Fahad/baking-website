/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          pink: '#E57399',
          'pink-light': '#F4A6BF',
          'pink-soft': '#FCE4EC',
          berry: '#8E244D',
          'berry-dark': '#6B1839',
          'berry-light': '#AD3A66',
          blush: '#FFF5F7',
          cream: '#FFF9FA',
          choco: '#3E2723',
          'choco-light': '#5D4037',
          'choco-muted': '#795548',
          gold: '#D4A373',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        script: ['"Pacifico"', 'cursive'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px -12px rgba(142, 36, 77, 0.14)',
        card: '0 10px 35px -15px rgba(62, 39, 35, 0.12)',
        glow: '0 12px 32px -10px rgba(229, 115, 153, 0.45)',
      },
      borderRadius: {
        '2xl': '1.125rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
};
