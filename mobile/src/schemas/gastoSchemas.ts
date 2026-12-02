import { z } from 'zod';

export const CATEGORIAS = ['Transporte', 'Hospedaje', 'Comida', 'Actividades', 'Otros'] as const;

/** Monto en pesos: hasta 8 enteros y 2 decimales; acepta punto o coma. */
const MONTO = /^\d{1,8}([.,]\d{1,2})?$/;

export function montoANumero(texto: string): number {
  return Number(texto.trim().replace(',', '.'));
}

/** Mismas reglas que GastoRequest y GastoService en el backend (CU-02, flujos 6a y 6b). */
export const gastoSchema = z.object({
  concepto: z.string().trim().min(2, 'Escribe al menos 2 caracteres.').max(100, 'Máximo 100 caracteres.'),
  monto: z
    .string()
    .trim()
    .refine((v) => MONTO.test(v), 'Escribe un monto válido (máximo 2 decimales).')
    .refine((v) => !MONTO.test(v) || montoANumero(v) > 0, 'El monto debe ser mayor que cero.'),
  categoria: z.enum(CATEGORIAS),
  pagadoPorId: z.number({ error: 'Elige quién pagó.' }).int().positive('Elige quién pagó.'),
  participantesIds: z.array(z.number().int()).min(1, 'Elige al menos un participante.'),
});

export type GastoForm = z.infer<typeof gastoSchema>;
