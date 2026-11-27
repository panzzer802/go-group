/**
 * Paleta de GO-GROUP (fuente única de colores).
 * La usan tailwind.config.js (clases de NativeWind) y src/theme/colores.ts
 * (degradados, SVG y estilos animados que no aceptan className).
 */
module.exports = {
  fondo: {
    arriba: '#1e1b4b', // indigo-950
    medio: '#312e81', // indigo-900
    abajo: '#020617', // slate-950
  },
  acento: {
    naranja: '#fb923c', // orange-400
    rosa: '#f43f5e', // rose-500
    indigo: '#6366f1', // indigo-500
    indigoFuerte: '#4f46e5', // indigo-600
    ambar: '#fcd34d', // amber-300
    esmeralda: '#34d399', // emerald-400
    cielo: '#38bdf8', // sky-400
    azul: '#3b82f6', // blue-500
    indigoProfundo: '#4338ca', // indigo-700
  },
  estado: {
    error: '#fb7185', // rose-400
    exito: '#34d399',
    aviso: '#fbbf24',
  },
  vidrio: {
    fondo: 'rgba(255,255,255,0.10)',
    fondoFuerte: 'rgba(255,255,255,0.15)',
    borde: 'rgba(255,255,255,0.15)',
  },
  texto: {
    principal: '#ffffff',
    secundario: 'rgba(255,255,255,0.6)',
    tenue: 'rgba(255,255,255,0.4)',
  },
};
