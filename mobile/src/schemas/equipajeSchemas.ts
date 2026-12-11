import { z } from 'zod';

/** Igual que ArticuloEquipajeRequest del backend (RF-22). */
export const articuloSchema = z.object({
  nombre: z.string().trim().min(1, 'Escribe qué hay que llevar.').max(80, 'Máximo 80 caracteres.'),
  asignadoAId: z.number().int().nullable(),
});

export type ArticuloForm = z.infer<typeof articuloSchema>;
