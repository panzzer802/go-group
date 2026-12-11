import { z } from 'zod';

/** Igual que ItinerarioIARequest del backend (RF-23). */
export const itinerarioIASchema = z.object({
  intereses: z.array(z.enum(['Comida', 'Playa', 'Cultura', 'Aventura', 'VidaNocturna', 'Descanso'])).max(6),
  ritmo: z.enum(['Tranquilo', 'Normal', 'Intenso']),
  comentario: z.string().trim().max(200, 'Máximo 200 caracteres.'),
});

export type ItinerarioIAForm = z.infer<typeof itinerarioIASchema>;
