import paleta from './paleta';

/** Colores para lo que no acepta className (degradados, SVG, estilos animados). */
export const colores = paleta;

/** Degradados reutilizables (expo-linear-gradient). */
export const degradados = {
  fondo: [paleta.fondo.arriba, paleta.fondo.medio, paleta.fondo.abajo] as const,
  accionPrincipal: [paleta.acento.naranja, paleta.acento.rosa] as const,
  accionSecundaria: [paleta.acento.indigo, paleta.acento.indigoFuerte] as const,
  planeta: [paleta.acento.cielo, paleta.acento.azul, paleta.acento.indigoProfundo] as const,
  vaca: [paleta.acento.ambar, paleta.acento.naranja] as const,
  brillo: ['rgba(255,255,255,0)', 'rgba(255,255,255,0.18)', 'rgba(255,255,255,0)'] as const,
};
