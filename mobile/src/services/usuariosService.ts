import type { ApiResponse } from '../types/api';
import type { ActualizarPerfilPeticion, Usuario } from '../types/dtos';
import { api, desenvolver } from './api';

export const usuariosService = {
  obtenerMiPerfil: async () => desenvolver(await api.get<ApiResponse<Usuario>>('/usuarios/me')),

  actualizarMiPerfil: async (datos: ActualizarPerfilPeticion) =>
    desenvolver(await api.put<ApiResponse<Usuario>>('/usuarios/me', datos)),
};
