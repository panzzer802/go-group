/** @type {import('tailwindcss').Config} */
const paleta = require('./src/theme/paleta');

module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        fondo: paleta.fondo,
        acento: paleta.acento,
        estado: paleta.estado,
        vidrio: paleta.vidrio,
      },
      // Plus Jakarta Sans: en React Native cada peso es una familia distinta,
      // por eso se usan clases font-jk, font-jk-bold, etc. (no font-bold).
      fontFamily: {
        jk: ['PlusJakartaSans_400Regular'],
        'jk-medium': ['PlusJakartaSans_500Medium'],
        'jk-semibold': ['PlusJakartaSans_600SemiBold'],
        'jk-bold': ['PlusJakartaSans_700Bold'],
        'jk-extrabold': ['PlusJakartaSans_800ExtraBold'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
