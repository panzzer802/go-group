import type { ApiResponse } from '../types/api';
import type { FiltrosCatalogo, PlantillaDetalle, PlantillaResumen, UsarPlantillaPeticion, ViajeDetalle } from '../types/dtos';
import { api, desenvolver } from './api';

/** Catálogo de viajes recomendados (RF-14). */
export const catalogoService = {
  listar: async (filtros: FiltrosCatalogo) =>
    desenvolver(await api.get<ApiResponse<PlantillaResumen[]>>('/catalogo', { params: filtros })),

  obtener: async (id: number) => desenvolver(await api.get<ApiResponse<PlantillaDetalle>>(`/catalogo/${id}`)),

  usar: async (id: number, datos: UsarPlantillaPeticion) =>
    desenvolver(await api.post<ApiResponse<ViajeDetalle>>(`/catalogo/${id}/usar`, datos)),
};
