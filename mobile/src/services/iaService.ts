import type { ApiResponse } from '../types/api';
import type { ItinerarioIAPeticion, PropuestaItinerario, RespuestaAsistente, UsosIA } from '../types/dtos';
import { api, desenvolver } from './api';

/**
 * Funciones con IA (RF-23). La IA se llama desde el backend: la app nunca ve la clave.
 * La generación puede tardar hasta un minuto (más la búsqueda de ubicaciones), por eso su tiempo
 * límite es mayor que el del resto de la API.
 */
export const iaService = {
  usos: async () => desenvolver(await api.get<ApiResponse<UsosIA>>('/ia/usos')),

  proponerItinerario: async (viajeId: number, datos: ItinerarioIAPeticion) =>
    desenvolver(await api.post<ApiResponse<PropuestaItinerario>>(`/viajes/${viajeId}/ia/itinerario`, datos, { timeout: 100_000 })),

  /** Asistente del viaje (RF-24): una pregunta, una respuesta. */
  preguntar: async (viajeId: number, pregunta: string) =>
    desenvolver(await api.post<ApiResponse<RespuestaAsistente>>(`/viajes/${viajeId}/ia/asistente`, { pregunta }, { timeout: 75_000 })),
};
