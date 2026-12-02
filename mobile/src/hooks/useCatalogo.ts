import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { catalogoService } from '../services/catalogoService';
import type { FiltrosCatalogo, UsarPlantillaPeticion } from '../types/dtos';
import { clavesViajes } from './useViajes';

const CINCO_MINUTOS = 5 * 60 * 1000;

export const clavesCatalogo = {
  lista: (filtros: FiltrosCatalogo) => ['catalogo', filtros] as const,
  detalle: (id: number) => ['catalogo', 'detalle', id] as const,
};

/** El catálogo cambia poco; al cambiar de filtro se conserva la lista anterior mientras llega la nueva. */
export function useCatalogo(filtros: FiltrosCatalogo) {
  return useQuery({
    queryKey: clavesCatalogo.lista(filtros),
    queryFn: () => catalogoService.listar(filtros),
    staleTime: CINCO_MINUTOS,
    placeholderData: keepPreviousData,
  });
}

export function usePlantilla(id: number) {
  return useQuery({ queryKey: clavesCatalogo.detalle(id), queryFn: () => catalogoService.obtener(id), staleTime: CINCO_MINUTOS });
}

/** Crea el viaje desde la plantilla; el viaje nuevo aparece en "Mis viajes". */
export function useUsarPlantilla(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (datos: UsarPlantillaPeticion) => catalogoService.usar(id, datos),
    onSuccess: (viaje) => {
      qc.setQueryData(clavesViajes.detalle(viaje.id), viaje);
      return qc.invalidateQueries({ queryKey: clavesViajes.todos, exact: true });
    },
  });
}
