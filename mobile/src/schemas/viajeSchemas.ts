import { differenceInCalendarDays } from 'date-fns';
import { z } from 'zod';

/** Duración máxima de un viaje (igual que ViajeService.MaxDias en el backend). */
export const MAX_DIAS_VIAJE = 60;

/** Caracteres permitidos en el código: sin 0/O ni 1/I (igual que el backend). */
export const ALFABETO_CODIGO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const codigoSchema = z
  .string()
  .trim()
  .toUpperCase()
  .length(6, 'El código tiene 6 caracteres.')
  .refine((c) => [...c].every((ch) => ALFABETO_CODIGO.includes(ch)), 'El código tiene caracteres no válidos.');

export const viajeSchema = z
  .object({
    nombre: z.string().trim().min(2, 'Ponle un nombre a tu viaje.').max(80, 'Máximo 80 caracteres.'),
    destino: z.string().trim().min(2, '¿A dónde van?').max(120, 'Máximo 120 caracteres.'),
    tipo: z.enum(['Individual', 'Grupal']),
    personas: z.number().int().min(1, 'Mínimo 1 persona.').max(8, 'Máximo 8 personas.'),
    fechaInicio: z.date({ error: 'Elige la fecha de inicio.' }),
    fechaFin: z.date({ error: 'Elige la fecha de fin.' }),
    presupuesto: z
      .string()
      .trim()
      .refine((v) => v === '' || /^\d{1,8}(\.\d{1,2})?$/.test(v), 'Escribe un monto válido (máximo 2 decimales).'),
  })
  .refine((d) => d.fechaFin >= d.fechaInicio, {
    message: 'La fecha de fin no puede ser anterior a la de inicio.',
    path: ['fechaFin'],
  })
  .refine((d) => differenceInCalendarDays(d.fechaFin, d.fechaInicio) < MAX_DIAS_VIAJE, {
    message: `Un viaje puede durar como máximo ${MAX_DIAS_VIAJE} días.`,
    path: ['fechaFin'],
  });

export type ViajeForm = z.infer<typeof viajeSchema>;
