import type { ApiResponse } from '../types/api';
import type { PlantillaDetalle, PlantillaPeticion, UsuarioAdmin } from '../types/dtos';
import { api, desenvolver } from './api';

/** Panel de administración (RF-15). Todas las rutas responden 403 si no eres Admin. */
export const adminService = {
  usuarios: async (buscar: string) =>
    desenvolver(await api.get<ApiResponse<UsuarioAdmin[]>>('/admin/usuarios', { params: buscar ? { buscar } : undefined })),

  cambiarEstado: async (id: number, activo: boolean) =>
    desenvolver(await api.patch<ApiResponse<UsuarioAdmin>>(`/admin/usuarios/${id}/estado`, { activo })),

  plantillas: async () => desenvolver(await api.get<ApiResponse<PlantillaDetalle[]>>('/admin/catalogo')),

  crearPlantilla: async (datos: PlantillaPeticion) => desenvolver(await api.post<ApiResponse<PlantillaDetalle>>('/catalogo', datos)),

  editarPlantilla: async (id: number, datos: PlantillaPeticion) =>
    desenvolver(await api.put<ApiResponse<PlantillaDetalle>>(`/catalogo/${id}`, datos)),

  eliminarPlantilla: async (id: number) => {
    await api.delete(`/catalogo/${id}`);
  },
};
