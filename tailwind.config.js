/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        botani: {
          bg: '#F7F3E8',         // Warm ivory
          surface: '#FFFEFA',    // Soft white
          parchment: '#EDE4D1',  // Parchment
          text: '#292D28',       // Charcoal
          muted: '#77786E',      // Muted stone
          forest: '#263D2C',     // Deep forest
          green: '#496B45',      // Botanical green
          'green-dark': '#263D2C', // Deep forest
          sage: '#A5B59A',       // Sage
          terracotta: '#B96D4A', // Terracotta
          gold: '#C5A15B',       // Muted gold
          border: '#EDE4D1',     // Parchment
          'border-subtle': '#F0E9DA',
          success: '#496B45',
        },
        forest: {
          DEFAULT: '#263D2C',
          dark: '#1C2E21',
          light: '#35523D',
        },
        sage: {
          DEFAULT: '#A5B59A',
          light: '#D3DDD0',
          subtle: '#E8EFE5',
        },
        ivory: '#F7F3E8',
        parchment: {
          DEFAULT: '#EDE4D1',
          light: '#F4ECE0',
          dark: '#E0D4BD',
        },
        terracotta: {
          DEFAULT: '#B96D4A',
          dark: '#9B5738',
          light: '#CF8563',
        },
        gold: {
          DEFAULT: '#C5A15B',
          dark: '#A68443',
          light: '#D9BC7D',
        },
        charcoal: '#292D28',
        stone: {
          DEFAULT: '#77786E',
          muted: '#8E9086',
        },
        'soft-white': '#FFFEFA',
      },
      fontFamily: {
        serif: ['Lora', '"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(41, 45, 40, 0.04), 0 1px 3px 0 rgba(41, 45, 40, 0.02)',
        elevated: '0 8px 28px -4px rgba(41, 45, 40, 0.08), 0 2px 8px -2px rgba(41, 45, 40, 0.04)',
        parchment: '0 4px 16px -2px rgba(185, 109, 74, 0.06)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      keyframes: {
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in-left': {
          '0%': { opacity: '0', transform: 'translateX(-10px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.5s ease-out forwards',
        'fade-in-left': 'fade-in-left 0.5s ease-out forwards',
      },
    },
  },
  plugins: [],
};
