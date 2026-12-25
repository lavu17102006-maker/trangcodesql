/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0f1117',
        panel: '#1b1f2a',
        accent: '#7c5cff',
      },
    },
  },
  plugins: [],
}
