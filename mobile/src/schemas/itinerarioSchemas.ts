import { z } from 'zod';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const MONTO = /^\d{1,8}([.,]\d{1,2})?$/;

/** Mismas reglas que ActividadRequest en el backend (RF-07). */
export const actividadSchema = z.object({
  titulo: z.string().trim().min(2, 'El título debe tener al menos 2 caracteres.').max(100, 'Máximo 100 caracteres.'),
  fecha: z.date(),
  /** 'HH:mm' o '' (sin hora). La elige el selector nativo. */
  hora: z.string().refine((v) => v === '' || HORA.test(v), 'Elige una hora válida.'),
  costo: z
    .string()
    .trim()
    .refine((v) => v === '' || MONTO.test(v), 'Escribe un costo válido (máximo 2 decimales).'),
  lugar: z.string().trim().max(150, 'Máximo 150 caracteres.'),
  descripcion: z.string().trim().max(500, 'Máximo 500 caracteres.'),
  /** Ubicación opcional para el mapa (RF-18): la eligen el buscador o el mapa, no se escribe. */
  latitud: z.number().min(-90).max(90).nullable(),
  longitud: z.number().min(-180).max(180).nullable(),
});

export type ActividadForm = z.infer<typeof actividadSchema>;
