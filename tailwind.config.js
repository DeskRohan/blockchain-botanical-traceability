/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Botanical Blue & Ivory Brand System (semantic aliases preserved for 100% compatibility)
        brand: {
          DEFAULT: '#0053E2',
          dark: '#003EB0',
          soft: '#EEF3FD',
          yellow: '#FFC220',
          'yellow-soft': '#FFF7DC',
          ivory: '#FCFAF6',
          sage: '#A3AA98',
          charcoal: '#302D2B',
        },
        botani: {
          bg: '#FCFAF6',             // Warm Ivory main canvas
          surface: '#FFFFFF',        // Crisp white surface
          parchment: '#F3F0E9',      // Subtle warm tint
          text: '#302D2B',           // Warm Charcoal primary text
          muted: '#66635C',          // Accessible muted slate
          forest: '#302D2B',         // Warm Charcoal structural ink
          green: '#0053E2',          // Primary Blue action/brand token
          'green-dark': '#003EB0',   // Primary Blue hover/active
          sage: '#A3AA98',           // Sage Grey botanical accent
          terracotta: '#B45309',     // Warm amber for pending/attention
          gold: '#FFC220',           // Accent Yellow highlights
          border: '#E5E1D8',         // Restrained hairline border
          'border-subtle': '#F0ECE4',
          success: '#0F766E',
        },
        forest: {
          DEFAULT: '#302D2B',
          dark: '#221F1E',
          light: '#45413E',
        },
        sage: {
          DEFAULT: '#A3AA98',
          light: '#D8DCD2',
          subtle: '#F1F3EE',
        },
        ivory: '#FCFAF6',
        parchment: {
          DEFAULT: '#E5E1D8',
          light: '#F5F2EC',
          dark: '#D4CFC3',
        },
        terracotta: {
          DEFAULT: '#B45309',
          dark: '#92400E',
          light: '#D97706',
        },
        gold: {
          DEFAULT: '#FFC220',
          dark: '#E0A800',
          light: '#FFD45C',
        },
        charcoal: '#302D2B',
        stone: {
          DEFAULT: '#66635C',
          muted: '#827F77',
        },
        'soft-white': '#FFFFFF',
      },
      fontFamily: {
        serif: ['Lora', '"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(48, 45, 43, 0.04)',
        elevated: '0 10px 28px -8px rgba(48, 45, 43, 0.10), 0 2px 6px -2px rgba(48, 45, 43, 0.04)',
        parchment: '0 1px 3px 0 rgba(48, 45, 43, 0.05)',
      },
      borderRadius: {
        xl: '0.625rem',   // 10px — crisp SaaS input/button
        '2xl': '0.75rem', // 12px — restrained card
        '3xl': '1rem',    // 16px — panel/modal
      },
      keyframes: {
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in-left': {
          '0%': { opacity: '0', transform: 'translateX(-8px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 0.35s ease-out forwards',
        'fade-in-left': 'fade-in-left 0.35s ease-out forwards',
      },
    },
  },
  plugins: [],
};
