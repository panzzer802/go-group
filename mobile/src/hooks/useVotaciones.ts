import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { votacionesService } from '../services/votacionesService';
import type { CrearVotacionPeticion, Votacion } from '../types/dtos';

export const clavesVotaciones = {
  lista: (viajeId: number) => ['viajes', viajeId, 'votaciones'] as const,
};

export function useVotaciones(viajeId: number) {
  return useQuery({ queryKey: clavesVotaciones.lista(viajeId), queryFn: () => votacionesService.listar(viajeId) });
}

/** Reemplaza una votación en la lista con la respuesta del servidor (sin volver a pedir todo). */
function useActualizarEnLista(viajeId: number) {
  const qc = useQueryClient();
  return (v: Votacion) =>
    qc.setQueryData<Votacion[]>(clavesVotaciones.lista(viajeId), (lista) => lista?.map((x) => (x.id === v.id ? v : x)));
}

export function useCrearVotacion(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (datos: CrearVotacionPeticion) => votacionesService.crear(viajeId, datos),
    onSuccess: () => qc.invalidateQueries({ queryKey: clavesVotaciones.lista(viajeId) }),
  });
}

export function useVotar(viajeId: number) {
  const qc = useQueryClient();
  const actualizar = useActualizarEnLista(viajeId);
  return useMutation({
    mutationFn: ({ votacionId, opcionId }: { votacionId: number; opcionId: number }) => votacionesService.votar(votacionId, opcionId),
    onSuccess: actualizar,
    // Si alguien cerró la votación o ya votaste desde otro celular, se recarga la lista.
    onError: () => qc.invalidateQueries({ queryKey: clavesVotaciones.lista(viajeId) }),
  });
}

export function useCerrarVotacion(viajeId: number) {
  const actualizar = useActualizarEnLista(viajeId);
  return useMutation({ mutationFn: (votacionId: number) => votacionesService.cerrar(votacionId), onSuccess: actualizar });
}
