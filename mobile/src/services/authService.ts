import type { ApiResponse } from '../types/api';
import type { AuthRespuesta, LoginPeticion, RegistroPeticion } from '../types/dtos';
import { api, desenvolver } from './api';

export const authService = {
  registro: async (datos: RegistroPeticion) =>
    desenvolver(await api.post<ApiResponse<AuthRespuesta>>('/auth/registro', datos)),

  login: async (datos: LoginPeticion) =>
    desenvolver(await api.post<ApiResponse<AuthRespuesta>>('/auth/login', datos)),

  /** Demo de solo lectura, sin registrarse. */
  invitado: async () => desenvolver(await api.post<ApiResponse<AuthRespuesta>>('/auth/invitado')),

  google: async (idToken: string) =>
    desenvolver(await api.post<ApiResponse<AuthRespuesta>>('/auth/google', { idToken })),
};
