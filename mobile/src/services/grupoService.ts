import type { ApiResponse } from '../types/api';
import type { Aportacion, PaseLista, VacaDetalle } from '../types/dtos';
import { urlServidor } from '../store/servidorStore';
import { api, desenvolver } from './api';
import { useAuthStore } from '../store/authStore';

/** Foto elegida con expo-image-picker. */
export interface ImagenElegida {
  uri: string;
  mimeType: string;
  nombre: string;
}

/** La vaca (RF-11) y el pase de lista (RF-13). */
export const grupoService = {
  vaca: async (viajeId: number) => desenvolver(await api.get<ApiResponse<VacaDetalle>>(`/viajes/${viajeId}/aportaciones`)),

  /** multipart/form-data: el monto con punto decimal y la imagen del comprobante. */
  registrarAportacion: async (viajeId: number, monto: number, imagen: ImagenElegida) => {
    const form = new FormData();
    form.append('monto', monto.toFixed(2));
    // En React Native, FormData acepta { uri, name, type } para subir un archivo local.
    form.append('comprobante', { uri: imagen.uri, name: imagen.nombre, type: imagen.mimeType } as unknown as Blob);
    return desenvolver(
      await api.post<ApiResponse<Aportacion>>(`/viajes/${viajeId}/aportaciones`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      }),
    );
  },

  confirmarAportacion: async (id: number) => desenvolver(await api.patch<ApiResponse<Aportacion>>(`/aportaciones/${id}/confirmar`)),

  /** Solo quien la registró y mientras siga pendiente; el servidor borra también el comprobante. */
  eliminarAportacion: async (id: number) => {
    await api.delete(`/aportaciones/${id}`);
  },

  paseActivo: async (viajeId: number) => desenvolver(await api.get<ApiResponse<PaseLista | null>>(`/viajes/${viajeId}/pases-lista/activo`)),

  lanzarPase: async (viajeId: number, mensaje: string | null) =>
    desenvolver(await api.post<ApiResponse<PaseLista>>(`/viajes/${viajeId}/pases-lista`, { mensaje })),

  confirmarPase: async (paseId: number) => desenvolver(await api.post<ApiResponse<PaseLista>>(`/pases-lista/${paseId}/confirmar`)),
};

/**
 * Fuente de imagen para un comprobante: la ruta es protegida, así que se manda el JWT en el
 * encabezado (el componente Image de React Native acepta `headers`).
 */
export function fuenteComprobante(ruta: string) {
  const token = useAuthStore.getState().token;
  return { uri: `${urlServidor()}${ruta}`, headers: token ? { Authorization: `Bearer ${token}` } : undefined };
}
