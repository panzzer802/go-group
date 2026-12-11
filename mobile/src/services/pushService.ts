import { api } from './api';

/** Registro del dispositivo para notificaciones (RF-19). */
export const pushService = {
  registrar: async (token: string) => {
    await api.put('/usuarios/me/push-token', { token });
  },
  quitar: async (token: string) => {
    await api.delete('/usuarios/me/push-token', { params: { token } });
  },
};
