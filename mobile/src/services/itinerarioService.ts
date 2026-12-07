import type { ApiResponse } from '../types/api';
import type { Actividad, ActividadPeticion, FiltroNotas, Lugar, Nota, NotaPeticion } from '../types/dtos';
import { api, desenvolver } from './api';

/** Itinerario (RF-07) y notas (RF-08). */
export const itinerarioService = {
  actividades: async (viajeId: number) =>
    desenvolver(await api.get<ApiResponse<Actividad[]>>(`/viajes/${viajeId}/actividades`)),

  crearActividad: async (viajeId: number, datos: ActividadPeticion) =>
    desenvolver(await api.post<ApiResponse<Actividad>>(`/viajes/${viajeId}/actividades`, datos)),

  editarActividad: async (id: number, datos: ActividadPeticion) =>
    desenvolver(await api.put<ApiResponse<Actividad>>(`/actividades/${id}`, datos)),

  eliminarActividad: async (id: number) => {
    await api.delete(`/actividades/${id}`);
  },

  /** Notas de una actividad o de un día (las notas de un día no tienen actividad). */
  notas: async (viajeId: number, filtro: FiltroNotas) =>
    desenvolver(await api.get<ApiResponse<Nota[]>>(`/viajes/${viajeId}/notas`, { params: filtro })),

  crearNota: async (viajeId: number, datos: NotaPeticion) =>
    desenvolver(await api.post<ApiResponse<Nota>>(`/viajes/${viajeId}/notas`, datos)),

  /** Buscar un lugar por nombre (RF-18); "cerca" es el destino del viaje. */
  buscarLugares: async (q: string, cerca?: string) =>
    desenvolver(await api.get<ApiResponse<Lugar[]>>('/lugares/buscar', { params: { q, cerca } })),

  eliminarNota: async (id: number) => {
    await api.delete(`/notas/${id}`);
  },
};
