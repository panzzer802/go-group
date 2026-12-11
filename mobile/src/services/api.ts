import axios, { AxiosError, type AxiosResponse } from 'axios';

import { useAuthStore } from '../store/authStore';
import { useConexionStore } from '../store/conexionStore';
import { urlServidor } from '../store/servidorStore';
import type { ApiResponse } from '../types/api';

/** Error normalizado que reciben las pantallas (código y mensaje de la API). */
export class ApiError extends Error {
  readonly code: string;
  readonly status?: number;

  constructor(code: string, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

export const api = axios.create({
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// 1) Interceptor de petición: agrega el JWT a cada llamada.
api.interceptors.request.use((config) => {
  // El servidor se puede cambiar desde la app (pantalla "Servidor"), así que se lee en cada petición.
  config.baseURL = `${urlServidor()}/api`;
  const { token, soloLectura } = useAuthStore.getState();
  // En la demo ni siquiera se envía (el servidor también lo rechaza).
  if (soloLectura && config.method !== 'get' && !config.url?.startsWith('/auth/')) {
    throw new ApiError('SOLO_LECTURA', 'Estás viendo la demo, que es de solo lectura. Crea tu cuenta para hacer cambios.', 403);
  }
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 2) Interceptor de respuesta: convierte cualquier error en ApiError y cierra la sesión ante un 401.
api.interceptors.response.use(
  (respuesta) => {
    useConexionStore.getState().marcar(false);
    return respuesta;
  },
  async (error: AxiosError<ApiResponse<unknown>>) => {
    if (error instanceof ApiError) return Promise.reject(error); // rechazada antes de salir (demo)
    // Sin respuesta = problema de red. Con respuesta (aunque sea un error) sí hay conexión.
    if (!axios.isCancel(error)) useConexionStore.getState().marcar(!error.response);
    const status = error.response?.status;
    const cuerpo = error.response?.data;

    if (status === 401 && useAuthStore.getState().token) {
      await useAuthStore.getState().cerrarSesion();
      return Promise.reject(new ApiError('SESION_EXPIRADA', 'Tu sesión expiró. Inicia sesión de nuevo.', 401));
    }
    if (cuerpo?.error) {
      return Promise.reject(new ApiError(cuerpo.error.code, cuerpo.error.message, status));
    }
    if (!error.response) {
      return Promise.reject(
        new ApiError(
          'SIN_CONEXION',
          'No pudimos conectar con el servidor. Revisa tu conexión y que la API esté encendida.',
        ),
      );
    }
    return Promise.reject(new ApiError('ERROR_DESCONOCIDO', 'Ocurrió un error inesperado. Intenta de nuevo.', status));
  },
);

/** Extrae `data` de ApiResponse<T>. */
export function desenvolver<T>(respuesta: AxiosResponse<ApiResponse<T>>): T {
  return respuesta.data.data as T;
}

/** Mensaje legible para mostrar en pantalla a partir de cualquier error. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Ocurrió un error inesperado.';
}
