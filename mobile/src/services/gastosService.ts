import type { ApiResponse } from '../types/api';
import type { Balance, Gasto, GastoPeticion, Pago, PagoPeticion } from '../types/dtos';
import { api, desenvolver } from './api';

/** Gastos (RF-09), balance y pagos entre integrantes (RF-10). */
export const gastosService = {
  listar: async (viajeId: number) => desenvolver(await api.get<ApiResponse<Gasto[]>>(`/viajes/${viajeId}/gastos`)),

  obtener: async (id: number) => desenvolver(await api.get<ApiResponse<Gasto>>(`/gastos/${id}`)),

  crear: async (viajeId: number, datos: GastoPeticion) =>
    desenvolver(await api.post<ApiResponse<Gasto>>(`/viajes/${viajeId}/gastos`, datos)),

  editar: async (id: number, datos: GastoPeticion) => desenvolver(await api.put<ApiResponse<Gasto>>(`/gastos/${id}`, datos)),

  eliminar: async (id: number) => {
    await api.delete(`/gastos/${id}`);
  },

  balance: async (viajeId: number) => desenvolver(await api.get<ApiResponse<Balance>>(`/viajes/${viajeId}/balance`)),

  registrarPago: async (viajeId: number, datos: PagoPeticion) =>
    desenvolver(await api.post<ApiResponse<Pago>>(`/viajes/${viajeId}/liquidaciones`, datos)),
};
