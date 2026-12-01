import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { itinerarioService } from '../services/itinerarioService';
import type { ActividadPeticion, NotaPeticion } from '../types/dtos';

export const clavesItinerario = {
  actividades: (viajeId: number) => ['viajes', viajeId, 'actividades'] as const,
  notas: (viajeId: number, actividadId: number) => ['viajes', viajeId, 'notas', actividadId] as const,
};

export function useActividades(viajeId: number) {
  return useQuery({
    queryKey: clavesItinerario.actividades(viajeId),
    queryFn: () => itinerarioService.actividades(viajeId),
    enabled: viajeId > 0,
  });
}

/** Crear (sin id) o editar (con id) una actividad. */
export function useGuardarActividad(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, datos }: { id?: number; datos: ActividadPeticion }) =>
      id ? itinerarioService.editarActividad(id, datos) : itinerarioService.crearActividad(viajeId, datos),
    onSuccess: () => qc.invalidateQueries({ queryKey: clavesItinerario.actividades(viajeId) }),
  });
}

export function useEliminarActividad(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => itinerarioService.eliminarActividad(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: clavesItinerario.actividades(viajeId) }),
  });
}

export function useNotas(viajeId: number, actividadId: number) {
  return useQuery({
    queryKey: clavesItinerario.notas(viajeId, actividadId),
    queryFn: () => itinerarioService.notas(viajeId, actividadId),
  });
}

export function useCrearNota(viajeId: number, actividadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (contenido: string) =>
      itinerarioService.crearNota(viajeId, { contenido, actividadId, fecha: null } satisfies NotaPeticion),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clavesItinerario.notas(viajeId, actividadId) });
      qc.invalidateQueries({ queryKey: clavesItinerario.actividades(viajeId) });
    },
  });
}

export function useEliminarNota(viajeId: number, actividadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => itinerarioService.eliminarNota(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: clavesItinerario.notas(viajeId, actividadId) });
      qc.invalidateQueries({ queryKey: clavesItinerario.actividades(viajeId) });
    },
  });
}
