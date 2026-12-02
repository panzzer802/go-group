import { useIsFocused } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { grupoService, type ImagenElegida } from '../services/grupoService';
import { clavesViajes } from './useViajes';

export const clavesGrupo = {
  vaca: (viajeId: number) => ['viajes', viajeId, 'vaca'] as const,
  pase: (viajeId: number) => ['viajes', viajeId, 'pase'] as const,
};

export function useVaca(viajeId: number) {
  return useQuery({ queryKey: clavesGrupo.vaca(viajeId), queryFn: () => grupoService.vaca(viajeId) });
}

/** Una aportación nueva o confirmada cambia la vaca, el detalle del viaje y "Mis viajes" (barra de progreso). */
function useInvalidarVaca(viajeId: number) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: clavesGrupo.vaca(viajeId) }),
      qc.invalidateQueries({ queryKey: clavesViajes.detalle(viajeId), exact: true }),
      qc.invalidateQueries({ queryKey: clavesViajes.todos, exact: true }),
    ]);
}

export function useRegistrarAportacion(viajeId: number) {
  const invalidar = useInvalidarVaca(viajeId);
  return useMutation({
    mutationFn: ({ monto, imagen }: { monto: number; imagen: ImagenElegida }) => grupoService.registrarAportacion(viajeId, monto, imagen),
    onSuccess: invalidar,
  });
}

export function useEliminarAportacion(viajeId: number) {
  const invalidar = useInvalidarVaca(viajeId);
  return useMutation({ mutationFn: (id: number) => grupoService.eliminarAportacion(id), onSuccess: invalidar });
}

export function useConfirmarAportacion(viajeId: number) {
  const invalidar = useInvalidarVaca(viajeId);
  return useMutation({ mutationFn: (id: number) => grupoService.confirmarAportacion(id), onSuccess: invalidar });
}

/**
 * Pase de lista vigente. No hay notificaciones push: mientras la pantalla está a la vista se
 * vuelve a consultar cada `cadaMs` (se detiene al salir de la pantalla o con la app en segundo plano).
 */
export function usePaseActivo(viajeId: number, { habilitado = true, cadaMs = 5000 } = {}) {
  const enFoco = useIsFocused();
  return useQuery({
    queryKey: clavesGrupo.pase(viajeId),
    queryFn: () => grupoService.paseActivo(viajeId),
    enabled: habilitado,
    refetchInterval: enFoco && habilitado ? cadaMs : false,
  });
}

export function useLanzarPase(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mensaje: string | null) => grupoService.lanzarPase(viajeId, mensaje),
    onSuccess: (pase) => qc.setQueryData(clavesGrupo.pase(viajeId), pase),
  });
}

export function useConfirmarPase(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (paseId: number) => grupoService.confirmarPase(paseId),
    onSuccess: (pase) => qc.setQueryData(clavesGrupo.pase(viajeId), pase),
    onError: () => qc.invalidateQueries({ queryKey: clavesGrupo.pase(viajeId) }),
  });
}
