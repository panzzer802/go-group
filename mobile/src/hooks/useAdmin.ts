import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminService } from '../services/adminService';
import type { PlantillaPeticion, UsuarioAdmin } from '../types/dtos';

export const clavesAdmin = {
  usuarios: (buscar: string) => ['admin', 'usuarios', buscar] as const,
  plantillas: ['admin', 'catalogo'] as const,
};

export function useUsuariosAdmin(buscar: string) {
  return useQuery({
    queryKey: clavesAdmin.usuarios(buscar),
    queryFn: () => adminService.usuarios(buscar),
    placeholderData: keepPreviousData,
  });
}

export function useCambiarEstadoUsuario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) => adminService.cambiarEstado(id, activo),
    // Se actualiza el usuario en todas las búsquedas guardadas.
    onSuccess: (u) =>
      qc.setQueriesData<UsuarioAdmin[]>({ queryKey: ['admin', 'usuarios'] }, (lista) => lista?.map((x) => (x.id === u.id ? u : x))),
  });
}

export function usePlantillasAdmin() {
  return useQuery({ queryKey: clavesAdmin.plantillas, queryFn: adminService.plantillas });
}

/** Cualquier cambio a una plantilla cambia también el catálogo que ven los usuarios. */
function useInvalidarCatalogo() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: clavesAdmin.plantillas }), qc.invalidateQueries({ queryKey: ['catalogo'] })]);
}

export function useGuardarPlantilla() {
  const invalidar = useInvalidarCatalogo();
  return useMutation({
    mutationFn: ({ id, datos }: { id?: number; datos: PlantillaPeticion }) =>
      id ? adminService.editarPlantilla(id, datos) : adminService.crearPlantilla(datos),
    onSuccess: invalidar,
  });
}

export function useEliminarPlantilla() {
  const invalidar = useInvalidarCatalogo();
  return useMutation({ mutationFn: (id: number) => adminService.eliminarPlantilla(id), onSuccess: invalidar });
}
