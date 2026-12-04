import { ApiError } from '../services/api';

/** El servidor respondió que ya no tienes acceso (403) o que el recurso ya no existe (404). */
export function accesoPerdido(error: unknown): error is ApiError {
  return error instanceof ApiError && (error.status === 403 || error.status === 404);
}

/**
 * ¿El error de esta consulta debe reemplazar el contenido de la pantalla? Si falla una ACTUALIZACIÓN (red lenta,
 * servidor caído) React Query conserva los datos anteriores: se siguen mostrando y el aviso
 * "Sin conexión" aparece aparte. Solo se ocultan si nunca llegaron o si se perdió el acceso.
 */
export function fallaDePantalla<T extends { error: Error | null; data: unknown }>(consulta: T): consulta is Extract<T, { error: Error }> {
  return consulta.error !== null && (consulta.data === undefined || accesoPerdido(consulta.error));
}
