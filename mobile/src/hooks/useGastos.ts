import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { gastosService } from '../services/gastosService';
import type { GastoPeticion, PagoPeticion } from '../types/dtos';

export const clavesGastos = {
  lista: (viajeId: number) => ['viajes', viajeId, 'gastos'] as const,
  balance: (viajeId: number) => ['viajes', viajeId, 'balance'] as const,
  detalle: (id: number) => ['gastos', id] as const,
};

/** Un gasto nuevo, editado o eliminado cambia la lista y el balance del viaje. */
function useInvalidarGastos(viajeId: number) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: clavesGastos.lista(viajeId) }),
      qc.invalidateQueries({ queryKey: clavesGastos.balance(viajeId) }),
    ]);
}

export function useGastos(viajeId: number) {
  return useQuery({ queryKey: clavesGastos.lista(viajeId), queryFn: () => gastosService.listar(viajeId) });
}

export function useGasto(id: number | undefined) {
  return useQuery({
    queryKey: clavesGastos.detalle(id ?? 0),
    queryFn: () => gastosService.obtener(id!),
    enabled: id !== undefined,
  });
}

export function useBalance(viajeId: number) {
  return useQuery({ queryKey: clavesGastos.balance(viajeId), queryFn: () => gastosService.balance(viajeId) });
}

/** Crear (sin id) o editar (con id) un gasto. */
export function useGuardarGasto(viajeId: number) {
  const qc = useQueryClient();
  const invalidar = useInvalidarGastos(viajeId);
  return useMutation({
    mutationFn: ({ id, datos }: { id?: number; datos: GastoPeticion }) =>
      id ? gastosService.editar(id, datos) : gastosService.crear(viajeId, datos),
    onSuccess: (gasto) => {
      qc.setQueryData(clavesGastos.detalle(gasto.id), gasto);
      return invalidar();
    },
  });
}

export function useEliminarGasto(viajeId: number) {
  const invalidar = useInvalidarGastos(viajeId);
  return useMutation({ mutationFn: (id: number) => gastosService.eliminar(id), onSuccess: invalidar });
}

export function useRegistrarPago(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (datos: PagoPeticion) => gastosService.registrarPago(viajeId, datos),
    onSuccess: () => qc.invalidateQueries({ queryKey: clavesGastos.balance(viajeId) }),
  });
}
