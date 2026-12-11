import type { ApiResponse } from '../types/api';
import type { TiposCambio } from '../types/dtos';
import { api, desenvolver } from './api';

/** Convertidor de monedas (RF-21). El servidor guarda el tipo de cambio 12 horas. */
export const monedasService = {
  tiposCambio: async () => desenvolver(await api.get<ApiResponse<TiposCambio>>('/monedas/tipos-cambio')),
};
