import type { ApiResponse } from '../types/api';
import type { ActualizarPerfilPeticion, Usuario } from '../types/dtos';
import { api, desenvolver } from './api';

export const usuariosService = {
  obtenerMiPerfil: async () => desenvolver(await api.get<ApiResponse<Usuario>>('/usuarios/me')),

  /** RF-03: sube la foto de perfil (multipart, campo "foto"). */
  subirFoto: async (imagen: { uri: string; mimeType: string; nombre: string }) => {
    const form = new FormData();
    form.append('foto', { uri: imagen.uri, name: imagen.nombre, type: imagen.mimeType } as unknown as Blob);
    return desenvolver(await api.put<ApiResponse<Usuario>>('/usuarios/me/foto', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }));
  },

  quitarFoto: async () => desenvolver(await api.delete<ApiResponse<Usuario>>('/usuarios/me/foto')),

  actualizarMiPerfil: async (datos: ActualizarPerfilPeticion) =>
    desenvolver(await api.put<ApiResponse<Usuario>>('/usuarios/me', datos)),
};
