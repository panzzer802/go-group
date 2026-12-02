/** Medidas del planeta compartidas por la versión Skia y el respaldo (mismo tamaño = sin saltos de layout). */
export function medidasPlaneta(d: number) {
  const ancho = Math.round(d * 1.56);
  const alto = Math.round(d * 1.12);
  return {
    ancho,
    alto,
    cx: ancho / 2,
    cy: alto / 2,
    radio: d / 2,
    /** Semiejes de la órbita del avión. */
    rx: d * 0.72,
    ry: d * 0.22,
    tamAvion: Math.round(d * 0.13),
    /** Ancho del halo en píxeles. */
    halo: Math.max(6, d * 0.05),
  };
}

export const COLOR_OCEANO_OSCURO = '#0A1A3A';
export const COLOR_ATMOSFERA = '#60A5FA';

export interface PropsPlaneta {
  /** Diámetro de la esfera en dp. El componente mide 1.56 × tamano de ancho para que quepa la órbita. */
  tamano?: number;
  conAvion?: boolean;
  /** false = pausado (p. ej. la pantalla no tiene el foco). */
  activo?: boolean;
  /** true = pausado; lo calcula el scroll en el hilo de UI cuando el planeta sale de la vista. */
  fueraDeVista?: { value: boolean };
  /** Avisa cuando empieza (true) y termina (false) el arrastre, para pausar el scroll de la lista. */
  onArrastre?: (arrastrando: boolean) => void;
}
