import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { equipajeService } from '../services/equipajeService';
import type { ArticuloEquipaje, ArticuloEquipajePeticion } from '../types/dtos';

export const claveEquipaje = (viajeId: number) => ['viajes', viajeId, 'equipaje'] as const;

export function useEquipaje(viajeId: number) {
  return useQuery({
    queryKey: claveEquipaje(viajeId),
    queryFn: () => equipajeService.listar(viajeId),
    enabled: viajeId > 0,
  });
}

export function useCrearArticulo(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (datos: ArticuloEquipajePeticion) => equipajeService.crear(viajeId, datos),
    onSuccess: (nuevo) => qc.setQueryData<ArticuloEquipaje[]>(claveEquipaje(viajeId), (l) => (l ? [...l, nuevo] : [nuevo])),
  });
}

/**
 * Editar un artículo. La casilla de "empacado" cambia al instante (optimista) y regresa
 * a como estaba si el servidor lo rechaza.
 */
export function useEditarArticulo(viajeId: number) {
  const qc = useQueryClient();
  const clave = claveEquipaje(viajeId);
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ArticuloEquipajePeticion }) => equipajeService.editar(id, datos),
    onMutate: async ({ id, datos }) => {
      await qc.cancelQueries({ queryKey: clave });
      const antes = qc.getQueryData<ArticuloEquipaje[]>(clave);
      qc.setQueryData<ArticuloEquipaje[]>(clave, (l) => l?.map((a) => (a.id === id ? { ...a, nombre: datos.nombre, empacado: datos.empacado } : a)));
      return { antes };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.antes) qc.setQueryData(clave, ctx.antes);
    },
    onSuccess: (editado) => qc.setQueryData<ArticuloEquipaje[]>(clave, (l) => l?.map((a) => (a.id === editado.id ? editado : a))),
  });
}

export function useEliminarArticulo(viajeId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => equipajeService.eliminar(id),
    onSuccess: (_r, id) => qc.setQueryData<ArticuloEquipaje[]>(claveEquipaje(viajeId), (l) => l?.filter((a) => a.id !== id)),
  });
}
