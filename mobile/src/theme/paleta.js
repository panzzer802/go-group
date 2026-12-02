/**
 * Paleta de GO-GROUP: fuente única de colores, con nombres SEMÁNTICOS (para qué sirve el color,
 * no cómo se ve). La usan tailwind.config.js (clases bg-fondo, text-texto-2…) y src/theme/colores.ts
 * (íconos, SVG y estilos animados que no aceptan className).
 *
 * Por ahora solo existe el tema oscuro. Para agregar el tema claro después basta con definir
 * `claro` con las MISMAS claves y elegir el tema activo aquí; ninguna pantalla cambia, porque
 * todas usan estos nombres y no colores directos (ver RESUMEN_SEMANA2, trabajo futuro).
 */
const oscuro = {
  fondo: '#0B0B0D', // fondo sólido de toda la app
  superficie: '#141417', // tarjetas, hoja inferior, barra de pestañas
  borde: '#26262B', // bordes de 1 px y separadores
  texto: {
    DEFAULT: '#F4F4F5', // texto principal
    2: '#A1A1AA', // texto secundario
    3: '#71717A', // placeholders y deshabilitado
  },
  acento: '#3B82F6', // ÚNICO color de acción
  'sobre-acento': '#FFFFFF', // texto sobre el acento
  peligro: '#F87171', // eliminar, salir y errores
  exito: '#4ADE80', // confirmaciones
};

module.exports = oscuro;
