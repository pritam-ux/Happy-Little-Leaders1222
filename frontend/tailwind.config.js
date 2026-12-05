/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      screens: {
        xs: '420px',
        '3xl': '1920px',
        '4xl': '2560px',
      },
      fontFamily: {
        sans: ['Figtree', 'system-ui', 'sans-serif'],
        display: ['"Baloo 2"', 'Figtree', 'system-ui', 'sans-serif'],
      },
      colors: {
        // One hue, two strengths: tangerine and its brighter shade, sunbeam.
        // Both come from the sunrise in the school logo; ink is the logo's navy.
        brand: {
          DEFAULT: '#FF6A00',
          50: '#FFF4E8',
          100: '#FFE4C7',
          200: '#FFCB94',
          300: '#FFAA57',
          400: '#FF8A26',
          500: '#FF6A00',
          600: '#E85A00',
          700: '#C24700',
          800: '#963700',
          900: '#6B2700',
        },
        gold: {
          DEFAULT: '#FFC21A',
          50: '#FFFAE8',
          100: '#FFF1C2',
          300: '#FFDD75',
          500: '#FFC21A',
          600: '#E5A800',
        },
        coral: {
          DEFAULT: '#FF8F1F',
          100: '#FFE7CC',
          500: '#FF8F1F',
          600: '#E87400',
        },
        // Legacy tone names used across the pages; all now sit inside the same orange-to-yellow family
        teal: {
          DEFAULT: '#FFB000',
          50: '#FFF8E5',
          100: '#FFEDB8',
          300: '#FFD166',
          500: '#FFB000',
          600: '#955600',
          700: '#8F5200',
        },
        indigo2: {
          DEFAULT: '#F25C00',
          100: '#FFE1CC',
          500: '#F25C00',
          600: '#C94A00',
        },
        leaf: {
          DEFAULT: '#FFD23F',
          100: '#FFF4CC',
          500: '#FFD23F',
          600: '#B8860B',
        },
        cream: '#FFFAF0',
        ivory: '#FFFBF2',
        sky2: '#FFE9C2',
        sun: '#FFE7A0',
        peach: '#FFD6BA',
        mint: '#FFF1C2',
        lilac: '#FFE1CC',
        ink: '#0F2D4A',
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(15, 45, 74, 0.18)',
        pop: '0 18px 40px -12px rgba(255, 106, 0, 0.45)',
        premium: '0 30px 60px -25px rgba(15, 45, 74, 0.25), 0 8px 20px -8px rgba(242, 92, 0, 0.18)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
        blob: '60% 40% 55% 45% / 50% 60% 40% 50%',
      },
      backgroundImage: {
        'mesh-warm': 'radial-gradient(at 18% 12%, rgba(255, 106, 0,0.18) 0px, transparent 45%), radial-gradient(at 82% 8%, rgba(255, 194, 26,0.22) 0px, transparent 45%), radial-gradient(at 70% 90%, rgba(255, 176, 0,0.18) 0px, transparent 45%), radial-gradient(at 10% 82%, rgba(242, 92, 0,0.16) 0px, transparent 45%)',
        'mesh-cool': 'radial-gradient(at 12% 18%, rgba(255, 176, 0,0.22) 0px, transparent 50%), radial-gradient(at 88% 22%, rgba(242, 92, 0,0.18) 0px, transparent 50%), radial-gradient(at 50% 90%, rgba(255, 143, 31,0.18) 0px, transparent 50%)',
        'mesh-cream': 'radial-gradient(at 30% 20%, rgba(255, 194, 26,0.25) 0px, transparent 45%), radial-gradient(at 80% 80%, rgba(255, 106, 0,0.18) 0px, transparent 50%)',
        'brand-gradient': 'linear-gradient(135deg, #FF6A00 0%, #FF8F1F 50%, #FFC21A 100%)',
        'cool-gradient': 'linear-gradient(135deg, #FFB000 0%, #F25C00 100%)',
        'warm-gradient': 'linear-gradient(135deg, #FFC21A 0%, #FF8F1F 50%, #FF6A00 100%)',
        'sunset-gradient': 'linear-gradient(135deg, #FF6A00 0%, #F25C00 100%)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-2deg)' },
          '50%': { transform: 'rotate(2deg)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        pulseSoft: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(255, 106, 0, 0.45)' },
          '50%': { boxShadow: '0 0 0 16px rgba(255, 106, 0, 0)' },
        },
        blob: {
          '0%, 100%': { borderRadius: '60% 40% 55% 45% / 50% 60% 40% 50%' },
          '33%': { borderRadius: '40% 60% 35% 65% / 60% 40% 60% 40%' },
          '66%': { borderRadius: '55% 45% 65% 35% / 45% 55% 45% 55%' },
        },
        spinSlow: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        sparkle: {
          '0%, 100%': { opacity: '0.4', transform: 'scale(0.85)' },
          '50%': { opacity: '1', transform: 'scale(1.1)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        wiggle: 'wiggle 2.5s ease-in-out infinite',
        fadeIn: 'fadeIn 300ms ease-out',
        slideUp: 'slideUp 600ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        shimmer: 'shimmer 6s ease-in-out infinite',
        pulseSoft: 'pulseSoft 2.4s ease-out infinite',
        blob: 'blob 14s ease-in-out infinite',
        spinSlow: 'spinSlow 24s linear infinite',
        sparkle: 'sparkle 2.4s ease-in-out infinite',
        marquee: 'marquee 30s linear infinite',
      },
    },
  },
  plugins: [],
};
