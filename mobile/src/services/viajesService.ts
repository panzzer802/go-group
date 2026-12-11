import type { ApiResponse } from '../types/api';
import type { EditarViajePeticion, Miembro, ViajeDetalle, ViajePeticion, ViajeResumen } from '../types/dtos';
import { api, desenvolver } from './api';

export const viajesService = {
  listar: async () => desenvolver(await api.get<ApiResponse<ViajeResumen[]>>('/viajes')),

  obtener: async (id: number) => desenvolver(await api.get<ApiResponse<ViajeDetalle>>(`/viajes/${id}`)),

  crear: async (datos: ViajePeticion) => desenvolver(await api.post<ApiResponse<ViajeDetalle>>('/viajes', datos)),

  editar: async (id: number, datos: EditarViajePeticion) =>
    desenvolver(await api.put<ApiResponse<ViajeDetalle>>(`/viajes/${id}`, datos)),

  eliminar: async (id: number) => {
    await api.delete(`/viajes/${id}`);
  },

  unirse: async (codigo: string) =>
    desenvolver(await api.post<ApiResponse<ViajeResumen>>('/viajes/unirse', { codigo })),

  miembros: async (id: number) => desenvolver(await api.get<ApiResponse<Miembro[]>>(`/viajes/${id}/miembros`)),

  /** RF-06: pasar el rol de organizador a otro integrante. */
  transferirOrganizador: async (viajeId: number, usuarioId: number) =>
    desenvolver(await api.put<ApiResponse<ViajeDetalle>>(`/viajes/${viajeId}/organizador`, { usuarioId })),

  quitarMiembro: async (viajeId: number, usuarioId: number) => {
    await api.delete(`/viajes/${viajeId}/miembros/${usuarioId}`);
  },
};
