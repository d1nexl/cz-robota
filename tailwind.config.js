export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: { ink: '#06281F' },
      // Найважча вага шрифту 800, тож старі font-black/extrabold трохи м'якші
      fontWeight: { bold: '700', extrabold: '700', black: '750' },
      fontFamily: {
        sans: ['Wix Madefor Display Variable', 'system-ui', 'Segoe UI', 'sans-serif'],
        display: ['Wix Madefor Display Variable', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
