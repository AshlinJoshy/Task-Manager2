/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          500: '#4f6ef7',
          600: '#3b55e6',
          700: '#2c42cc',
        }
      },
      boxShadow: {
        card: '0 2px 8px rgba(0,0,0,0.08)',
        modal: '0 20px 60px rgba(0,0,0,0.2)',
      }
    },
  },
  plugins: [],
}
