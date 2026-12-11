import { create } from 'zustand';

import type { CategoriaDestino, ClimaViaje, PlantillaResumen } from '../types/dtos';

export type DuracionPreferida = 'express' | 'finde' | 'largo';

/** Respuestas del mini cuestionario de Explorar. Todo es opcional (null = "me da igual"). */
export interface Preferencias {
  personas: number | null;
  clima: ClimaViaje | null;
  duracion: DuracionPreferida | null;
  /** Presupuesto máximo por persona en pesos. */
  presupuesto: number | null;
  intereses: CategoriaDestino[];
}

export const SIN_PREFERENCIAS: Preferencias = { personas: null, clima: null, duracion: null, presupuesto: null, intereses: [] };

interface Estado {
  preferencias: Preferencias;
  /** true cuando ya se contestó o se saltó el cuestionario en esta sesión de la app. */
  respondido: boolean;
  guardar: (p: Preferencias) => void;
  saltar: () => void;
}

/** Vive en memoria: al abrir la app de nuevo, Explorar vuelve a ofrecer el cuestionario. */
export const usePreferenciasStore = create<Estado>((set) => ({
  preferencias: SIN_PREFERENCIAS,
  respondido: false,
  guardar: (preferencias) => set({ preferencias, respondido: true }),
  saltar: () => set({ preferencias: SIN_PREFERENCIAS, respondido: true }),
}));

const enDuracion = (d: DuracionPreferida, dias: number) => (d === 'express' ? dias <= 2 : d === 'finde' ? dias >= 2 && dias <= 3 : dias >= 4);

/**
 * Puntaje de una plantilla según las preferencias (mayor = mejor). Cada respuesta suma si coincide y
 * resta si se aleja; lo que no se contestó no cuenta. Sirve para ordenar, no para ocultar.
 */
export function puntaje(p: PlantillaResumen, pref: Preferencias): number {
  let s = 0;
  if (pref.personas !== null) {
    if (pref.personas >= p.personasMin && pref.personas <= p.personasMax) s += 3;
    else s -= Math.min(3, Math.abs(pref.personas < p.personasMin ? p.personasMin - pref.personas : pref.personas - p.personasMax));
  }
  if (pref.clima !== null && p.clima) s += p.clima === pref.clima ? 2 : -1;
  if (pref.duracion !== null) s += enDuracion(pref.duracion, p.duracionDias) ? 2 : -1;
  if (pref.presupuesto !== null) {
    const exceso = p.costoEstimadoPorPersona / pref.presupuesto;
    s += exceso <= 1 ? 2 : exceso <= 1.3 ? 0 : -2;
  }
  if (pref.intereses.length > 0 && p.categoria) s += pref.intereses.includes(p.categoria) ? 3 : 0;
  return s;
}

/** Plantillas ordenadas: mejor puntaje primero; si empatan, la más barata. */
export function ordenarRecomendaciones(lista: PlantillaResumen[], pref: Preferencias) {
  return lista
    .map((p) => ({ p, s: puntaje(p, pref) }))
    .sort((a, b) => b.s - a.s || a.p.costoEstimadoPorPersona - b.p.costoEstimadoPorPersona);
}
