export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: { ink: '#06281F' },
      // Onest у вазі 800–900 надто важкий, тож старі font-black/extrabold м'якші
      fontWeight: { bold: '600', extrabold: '650', black: '700' },
      fontFamily: {
        sans: ['Onest Variable', 'system-ui', 'Segoe UI', 'sans-serif'],
        display: ['Unbounded Variable', 'Onest Variable', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
