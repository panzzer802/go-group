import type { ApiResponse } from '../types/api';
import type { ArticuloEquipaje, ArticuloEquipajePeticion } from '../types/dtos';
import { api, desenvolver } from './api';

/** Lista de equipaje compartida (RF-22). */
export const equipajeService = {
  listar: async (viajeId: number) =>
    desenvolver(await api.get<ApiResponse<ArticuloEquipaje[]>>(`/viajes/${viajeId}/equipaje`)),

  crear: async (viajeId: number, datos: ArticuloEquipajePeticion) =>
    desenvolver(await api.post<ApiResponse<ArticuloEquipaje>>(`/viajes/${viajeId}/equipaje`, datos)),

  /** Reemplaza nombre, asignación y empacado. */
  editar: async (id: number, datos: ArticuloEquipajePeticion) =>
    desenvolver(await api.put<ApiResponse<ArticuloEquipaje>>(`/equipaje/${id}`, datos)),

  eliminar: async (id: number) => {
    await api.delete(`/equipaje/${id}`);
  },
};
