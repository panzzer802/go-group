import paleta from './paleta';

/**
 * Colores para lo que no acepta className (íconos de lucide, SVG, estilos animados).
 * Mismos tokens semánticos que las clases de Tailwind (bg-fondo, text-texto-2…).
 */
export const colores = {
  fondo: paleta.fondo,
  superficie: paleta.superficie,
  borde: paleta.borde,
  texto: paleta.texto.DEFAULT,
  texto2: paleta.texto[2],
  texto3: paleta.texto[3],
  acento: paleta.acento,
  acentoBoton: paleta['acento-boton'],
  sobreAcento: paleta['sobre-acento'],
  peligro: paleta.peligro,
  exito: paleta.exito,
} as const;

/** Grosor de trazo de todos los íconos de línea (lucide). */
export const TRAZO_ICONO = 1.75;
