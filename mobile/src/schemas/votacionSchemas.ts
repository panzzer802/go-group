import { z } from 'zod';

export const MIN_OPCIONES = 2;
export const MAX_OPCIONES = 8;

/** Mismas reglas que CrearVotacionRequest y VotacionService (RF-12). */
export const votacionSchema = z
  .object({
    pregunta: z.string().trim().min(3, 'Escribe la pregunta (mínimo 3 caracteres).').max(150, 'Máximo 150 caracteres.'),
    opciones: z.array(z.object({ texto: z.string().trim().max(100, 'Máximo 100 caracteres.') })).max(MAX_OPCIONES, `Máximo ${MAX_OPCIONES} opciones.`),
  })
  .superRefine((d, ctx) => {
    const llenas = d.opciones.map((o) => o.texto.trim()).filter(Boolean);
    if (llenas.length < MIN_OPCIONES) {
      ctx.addIssue({ code: 'custom', path: ['opciones'], message: `Escribe al menos ${MIN_OPCIONES} opciones.` });
    }
    if (new Set(llenas.map((t) => t.toLowerCase())).size !== llenas.length) {
      ctx.addIssue({ code: 'custom', path: ['opciones'], message: 'Hay opciones repetidas.' });
    }
  });

export type VotacionForm = z.infer<typeof votacionSchema>;

/** Crear un viaje desde una plantilla del catálogo (RF-14). */
export const usarPlantillaSchema = z.object({
  nombre: z
    .string()
    .trim()
    .max(80, 'Máximo 80 caracteres.')
    .refine((v) => v === '' || v.length >= 2, 'Mínimo 2 caracteres.'),
  tipo: z.enum(['Individual', 'Grupal']),
  fechaInicio: z.date({ error: 'Elige la fecha de salida.' }),
});

export type UsarPlantillaForm = z.infer<typeof usarPlantillaSchema>;

/** Una opción nueva de la ruleta (RF-16). */
export const opcionRuletaSchema = z.object({
  texto: z.string().trim().min(1, 'Escribe una opción.').max(30, 'Máximo 30 caracteres.'),
});

export type OpcionRuletaForm = z.infer<typeof opcionRuletaSchema>;
