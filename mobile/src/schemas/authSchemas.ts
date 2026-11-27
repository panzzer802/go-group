import { z } from 'zod';

/** Mismas reglas que el backend (sección 2.6): mínimo 8 caracteres, al menos una letra y un número. */
export const passwordSchema = z
  .string()
  .min(8, 'Debe tener al menos 8 caracteres.')
  .regex(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/, 'Debe incluir al menos una letra.')
  .regex(/\d/, 'Debe incluir al menos un número.');

const correoSchema = z
  .string()
  .trim()
  .min(1, 'Escribe tu correo.')
  .max(150, 'El correo es demasiado largo.')
  .email('Escribe un correo válido.');

export const loginSchema = z.object({
  correo: correoSchema,
  password: z.string().min(1, 'Escribe tu contraseña.'),
});

export const registroSchema = z
  .object({
    nombre: z.string().trim().min(2, 'Escribe tu nombre.').max(80, 'Máximo 80 caracteres.'),
    correo: correoSchema,
    password: passwordSchema,
    confirmar: z.string().min(1, 'Confirma tu contraseña.'),
  })
  .refine((d) => d.password === d.confirmar, {
    message: 'Las contraseñas no coinciden.',
    path: ['confirmar'],
  });

export const perfilSchema = z.object({
  nombre: z.string().trim().min(2, 'Escribe tu nombre.').max(80, 'Máximo 80 caracteres.'),
});

export type LoginForm = z.infer<typeof loginSchema>;
export type RegistroForm = z.infer<typeof registroSchema>;
export type PerfilForm = z.infer<typeof perfilSchema>;
