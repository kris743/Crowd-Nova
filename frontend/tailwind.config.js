/** @type {import('tailwindcss').Config} */
export default {
  // Tell Tailwind which files contain CSS class names to scan
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // ─── SIMHASTHA SMART Brand Colors ───────────────────────────────
      colors: {
        // Navy Blue – primary brand color (command centre feel)
        navy: {
          50:  '#e8edf5',
          100: '#c5d1e8',
          200: '#9db3d8',
          300: '#7294c8',
          400: '#517dbf',
          500: '#2d66b6',
          600: '#275faf',
          700: '#1f55a6',
          800: '#174b9e',
          900: '#0d3a8f',    // ← Main navy blue
          950: '#0a2d7a',
        },
        // Saffron – accent color (Indian cultural identity)
        saffron: {
          50:  '#fff8e1',
          100: '#ffecb3',
          200: '#ffe082',
          300: '#ffd54f',
          400: '#ffca28',
          500: '#FF9933',    // ← Classic saffron
          600: '#FF8C00',
          700: '#e67e00',
          800: '#cc6f00',
          900: '#b35f00',
        },
        // Status Colors
        status: {
          safe:     '#22c55e',   // Green
          warning:  '#eab308',   // Yellow
          danger:   '#ef4444',   // Red
          info:     '#3b82f6',   // Blue
        }
      },
      // ─── Custom Fonts ───────────────────────────────────────────────
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      // ─── Box Shadows ────────────────────────────────────────────────
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)',
        'card-hover': '0 4px 6px -1px rgba(0,0,0,0.15), 0 2px 4px -2px rgba(0,0,0,0.1)',
        'panel': '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)',
      }
    },
  },
  plugins: [],
}
