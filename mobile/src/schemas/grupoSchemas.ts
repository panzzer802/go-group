import { z } from 'zod';

const MONTO = /^\d{1,8}([.,]\d{1,2})?$/;
const montoANumero = (v: string) => Number(v.trim().replace(',', '.'));

/** Aportación a la vaca (RF-11): mismas reglas que AportacionService. */
export const aportacionSchema = z.object({
  monto: z
    .string()
    .trim()
    .refine((v) => MONTO.test(v), 'Escribe un monto válido (máximo 2 decimales).')
    .refine((v) => !MONTO.test(v) || montoANumero(v) > 0, 'El monto debe ser mayor que cero.'),
  comprobante: z.object({ uri: z.string(), mimeType: z.string(), nombre: z.string() }, { error: 'Elige la foto del comprobante.' }),
});

export type AportacionForm = z.infer<typeof aportacionSchema>;

/** Pase de lista (RF-13): mensaje opcional. */
export const paseSchema = z.object({ mensaje: z.string().trim().max(120, 'Máximo 120 caracteres.') });

export type PaseForm = z.infer<typeof paseSchema>;

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Plantilla del catálogo (RF-15): mismas reglas que PlantillaRequest y AdminService. */
export const plantillaSchema = z
  .object({
    titulo: z.string().trim().min(3, 'Mínimo 3 caracteres.').max(100, 'Máximo 100 caracteres.'),
    destino: z.string().trim().min(2, 'Mínimo 2 caracteres.').max(120, 'Máximo 120 caracteres.'),
    duracionDias: z.string().regex(/^\d{1,2}$/, 'Escribe un número.').refine((v) => +v >= 1 && +v <= 30, 'De 1 a 30 días.'),
    personasMin: z.string().regex(/^\d$/, 'De 1 a 8.').refine((v) => +v >= 1 && +v <= 8, 'De 1 a 8.'),
    personasMax: z.string().regex(/^\d$/, 'De 1 a 8.').refine((v) => +v >= 1 && +v <= 8, 'De 1 a 8.'),
    costo: z.string().trim().refine((v) => MONTO.test(v), 'Escribe un costo válido.'),
    descripcion: z.string().trim().max(1000, 'Máximo 1000 caracteres.'),
    activa: z.boolean(),
    actividades: z.array(
      z.object({
        dia: z.string().regex(/^\d{1,2}$/, 'Día inválido.'),
        hora: z.string().refine((v) => v === '' || HORA.test(v), 'Hora inválida.'),
        titulo: z.string().trim().min(2, 'Mínimo 2 caracteres.').max(100, 'Máximo 100 caracteres.'),
        costo: z.string().trim().refine((v) => v === '' || MONTO.test(v), 'Costo inválido.'),
      }),
    ),
  })
  .superRefine((d, ctx) => {
    if (+d.personasMax < +d.personasMin) ctx.addIssue({ code: 'custom', path: ['personasMax'], message: 'No puede ser menor que el mínimo.' });
    d.actividades.forEach((a, i) => {
      if (+a.dia < 1 || +a.dia > +d.duracionDias)
        ctx.addIssue({ code: 'custom', path: ['actividades', i, 'dia'], message: `Del día 1 al ${d.duracionDias}.` });
    });
  });

export type PlantillaForm = z.infer<typeof plantillaSchema>;

export { montoANumero };
