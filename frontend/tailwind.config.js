/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'ra': ['Oswald', '"Alternate Gothic Pro"', 'sans-serif'],
        'oswald': ['Oswald', 'sans-serif'],
        'syne': ['Syne', 'sans-serif'],
        'mono-ra': ['"Roboto Mono"', 'monospace'],
        'briston': ['Oswald', 'Briston', 'sans-serif'],
        'jakarta': ['"Plus Jakarta Sans"', 'sans-serif'],
        'inter': ['Inter', 'sans-serif'],
        'heading': ['Oswald', '"Plus Jakarta Sans"', 'sans-serif'],
        'taskor': ['Taskor', 'sans-serif'],
        'montserrat': ['Montserrat', 'sans-serif'],
      },
      colors: {
        'tix-orange': '#ff5a00',
        'eventbrite': {
          dark: '#1e0a3c',
          gray: {
            50: '#f9fafb',
            100: '#f3f4f6',
            200: '#e5e7eb',
            300: '#d1d5db',
            400: '#9ca3af',
            500: '#6b7280',
            600: '#4b5563',
            700: '#374151',
            800: '#1f2937',
            900: '#111827',
          },
          orange: '#f53003',
        },
        zinc: {
          50: '#fafafa',
          100: '#f4f4f5',
          200: '#e4e4e7',
          300: '#d4d4d8',
          400: '#a1a1aa',
          500: '#71717a',
          600: '#52525b',
          700: '#3f3f46',
          800: '#27272a',
          900: '#18181b',
        },
      },
    },
  },
  plugins: [],
}
