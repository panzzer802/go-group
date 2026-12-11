import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { iaService } from '../services/iaService';
import { itinerarioService } from '../services/itinerarioService';
import type { ActividadPropuesta, ItinerarioIAPeticion } from '../types/dtos';
import { clavesItinerario } from './useItinerario';

export const claveUsosIA = ['ia', 'usos'] as const;

export function useUsosIA(habilitado = true) {
  return useQuery({ queryKey: claveUsosIA, queryFn: iaService.usos, enabled: habilitado });
}

/** Pide la propuesta (RF-23). No guarda nada; solo actualiza los usos que quedan. */
export function useProponerItinerario(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (datos: ItinerarioIAPeticion) => iaService.proponerItinerario(viajeId, datos),
    onSuccess: (p) => qc.setQueryData(claveUsosIA, (u: Awaited<ReturnType<typeof iaService.usos>> | undefined) => (u ? { ...u, restantesItinerario: p.usosRestantes } : u)),
    onSettled: () => qc.invalidateQueries({ queryKey: claveUsosIA }),
  });
}

/** Pregunta al asistente del viaje (RF-24). */
export function usePreguntarAsistente(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (pregunta: string) => iaService.preguntar(viajeId, pregunta),
    onSuccess: (r) => qc.setQueryData(claveUsosIA, (u: Awaited<ReturnType<typeof iaService.usos>> | undefined) => (u ? { ...u, restantesAsistente: r.usosRestantes } : u)),
    onSettled: () => qc.invalidateQueries({ queryKey: claveUsosIA }),
  });
}

/**
 * Agrega las actividades elegidas, una por una, con las reglas normales del itinerario
 * (POST /viajes/{id}/actividades). Regresa las que fallaron para que el usuario pueda reintentar.
 */
export function useAgregarPropuestas(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ actividades, alAvanzar }: { actividades: ActividadPropuesta[]; alAvanzar?: (hechas: number) => void }) => {
      const fallidas: { actividad: ActividadPropuesta; error: string }[] = [];
      let hechas = 0;
      for (const actividad of actividades) {
        try {
          await itinerarioService.crearActividad(viajeId, actividad);
        } catch (e) {
          fallidas.push({ actividad, error: e instanceof Error ? e.message : 'Error desconocido' });
        }
        alAvanzar?.(++hechas);
      }
      return { agregadas: actividades.length - fallidas.length, fallidas };
    },
    onSettled: () => qc.invalidateQueries({ queryKey: clavesItinerario.actividades(viajeId) }),
  });
}
