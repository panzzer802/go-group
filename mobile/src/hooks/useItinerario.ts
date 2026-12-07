import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { itinerarioService } from '../services/itinerarioService';
import type { ActividadPeticion, FiltroNotas, NotaPeticion } from '../types/dtos';

export const clavesItinerario = {
  actividades: (viajeId: number) => ['viajes', viajeId, 'actividades'] as const,
  notasActividad: (viajeId: number, actividadId: number) => ['viajes', viajeId, 'notas', 'actividad', actividadId] as const,
  notasDia: (viajeId: number, fecha: string) => ['viajes', viajeId, 'notas', 'dia', fecha] as const,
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

/** Clave de caché de unas notas: por actividad o por día. */
function claveNotas(viajeId: number, filtro: FiltroNotas) {
  return filtro.actividadId !== undefined
    ? clavesItinerario.notasActividad(viajeId, filtro.actividadId)
    : clavesItinerario.notasDia(viajeId, filtro.fecha);
}

export function useNotas(viajeId: number, filtro: FiltroNotas) {
  return useQuery({
    queryKey: claveNotas(viajeId, filtro),
    queryFn: () => itinerarioService.notas(viajeId, filtro),
  });
}

/** Al agregar o borrar una nota de una actividad cambia también su contador en la lista. */
function useInvalidarNotas(viajeId: number, filtro: FiltroNotas) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: claveNotas(viajeId, filtro) }),
      filtro.actividadId !== undefined ? qc.invalidateQueries({ queryKey: clavesItinerario.actividades(viajeId) }) : null,
    ]);
}

export function useCrearNota(viajeId: number, filtro: FiltroNotas) {
  const invalidar = useInvalidarNotas(viajeId, filtro);
  return useMutation({
    mutationFn: (contenido: string) =>
      itinerarioService.crearNota(viajeId, {
        contenido,
        actividadId: filtro.actividadId ?? null,
        fecha: filtro.fecha ?? null,
      } satisfies NotaPeticion),
    onSuccess: invalidar,
  });
}

export function useEliminarNota(viajeId: number, filtro: FiltroNotas) {
  const invalidar = useInvalidarNotas(viajeId, filtro);
  return useMutation({
    mutationFn: (id: number) => itinerarioService.eliminarNota(id),
    onSuccess: invalidar,
  });
}

/** Buscar lugares (RF-18). El servidor guarda los resultados; aquí no se repite la misma búsqueda. */
export function useBuscarLugares(q: string, cerca: string | undefined) {
  return useQuery({
    queryKey: ['lugares', q.toLowerCase(), cerca ?? ''],
    queryFn: () => itinerarioService.buscarLugares(q, cerca),
    enabled: q.length >= 3,
    staleTime: Infinity,
    gcTime: 60 * 60 * 1000,
    retry: 0,
  });
}
