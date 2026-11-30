/** @type {import('tailwindcss').Config} */
const paleta = require('./src/theme/paleta');

module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Solo tokens semánticos (ver src/theme/paleta.js).
      colors: paleta,
      // Una sola familia: Plus Jakarta Sans en 3 pesos. En React Native cada peso es una
      // familia distinta, por eso se usan font-jk, font-jk-medium y font-jk-semibold (no font-bold).
      fontFamily: {
        jk: ['PlusJakartaSans_400Regular'],
        'jk-medium': ['PlusJakartaSans_500Medium'],
        'jk-semibold': ['PlusJakartaSans_600SemiBold'],
      },
    },
  },
  plugins: [],
};
