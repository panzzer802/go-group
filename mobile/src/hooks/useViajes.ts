import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { viajesService } from '../services/viajesService';
import type { EditarViajePeticion, ViajePeticion } from '../types/dtos';

export const clavesViajes = {
  todos: ['viajes'] as const,
  detalle: (id: number) => ['viajes', id] as const,
};

export function useMisViajes() {
  return useQuery({ queryKey: clavesViajes.todos, queryFn: viajesService.listar });
}

export function useViaje(id: number, habilitado = true) {
  return useQuery({
    queryKey: clavesViajes.detalle(id),
    queryFn: () => viajesService.obtener(id),
    enabled: habilitado && id > 0,
  });
}

export function useCrearViaje() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (datos: ViajePeticion) => viajesService.crear(datos),
    onSuccess: (viaje) => {
      qc.setQueryData(clavesViajes.detalle(viaje.id), viaje);
      qc.invalidateQueries({ queryKey: clavesViajes.todos, exact: true });
    },
  });
}

export function useEditarViaje(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (datos: EditarViajePeticion) => viajesService.editar(id, datos),
    onSuccess: (viaje) => {
      qc.setQueryData(clavesViajes.detalle(id), viaje);
      // Al mover las fechas, el servidor mueve también las actividades y notas.
      qc.invalidateQueries({ queryKey: clavesViajes.detalle(id) });
      qc.invalidateQueries({ queryKey: clavesViajes.todos, exact: true });
    },
  });
}

export function useEliminarViaje() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => viajesService.eliminar(id),
    onSuccess: (_, id) => {
      qc.removeQueries({ queryKey: clavesViajes.detalle(id) });
      qc.invalidateQueries({ queryKey: clavesViajes.todos, exact: true });
    },
  });
}

export function useUnirseViaje() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (codigo: string) => viajesService.unirse(codigo),
    onSuccess: () => qc.invalidateQueries({ queryKey: clavesViajes.todos, exact: true }),
  });
}

/** RF-06: el organizador pasa su rol a otro integrante. */
export function useTransferirOrganizador(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (usuarioId: number) => viajesService.transferirOrganizador(viajeId, usuarioId),
    onSuccess: (viaje) => {
      qc.setQueryData(clavesViajes.detalle(viajeId), viaje);
      qc.invalidateQueries({ queryKey: clavesViajes.todos, exact: true });
    },
  });
}

/** Quitar a un integrante (organizador) o salirse uno mismo (participante). */
export function useQuitarMiembro(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (usuarioId: number) => viajesService.quitarMiembro(viajeId, usuarioId),
    onSuccess: () => qc.invalidateQueries({ queryKey: clavesViajes.todos }),
  });
}
