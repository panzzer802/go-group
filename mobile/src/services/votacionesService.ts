import type { ApiResponse } from '../types/api';
import type { CrearVotacionPeticion, Votacion } from '../types/dtos';
import { api, desenvolver } from './api';

/** Votaciones del viaje (RF-12). */
export const votacionesService = {
  listar: async (viajeId: number) => desenvolver(await api.get<ApiResponse<Votacion[]>>(`/viajes/${viajeId}/votaciones`)),

  crear: async (viajeId: number, datos: CrearVotacionPeticion) =>
    desenvolver(await api.post<ApiResponse<Votacion>>(`/viajes/${viajeId}/votaciones`, datos)),

  votar: async (votacionId: number, opcionId: number) =>
    desenvolver(await api.post<ApiResponse<Votacion>>(`/votaciones/${votacionId}/votos`, { opcionId })),

  cerrar: async (votacionId: number) => desenvolver(await api.patch<ApiResponse<Votacion>>(`/votaciones/${votacionId}/cerrar`)),
};
