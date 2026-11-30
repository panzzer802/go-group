/**
 * Avatares de animales predeterminados. La clave se guarda en Usuarios.AvatarAnimal
 * (VARCHAR(30)) y es la misma que valida el backend (UsuarioService.AvataresValidos).
 * El dibujo de cada animal es una ilustración SVG en components/ui/AvatarAnimal.tsx.
 */
export const AVATARES = {
  panda: { nombre: 'Panda' },
  zorro: { nombre: 'Zorro' },
  koala: { nombre: 'Koala' },
  leon: { nombre: 'León' },
  rana: { nombre: 'Rana' },
  pinguino: { nombre: 'Pingüino' },
  gato: { nombre: 'Gato' },
  perro: { nombre: 'Perro' },
  buho: { nombre: 'Búho' },
  tigre: { nombre: 'Tigre' },
  conejo: { nombre: 'Conejo' },
  ajolote: { nombre: 'Ajolote' },
} as const;

export type ClaveAvatar = keyof typeof AVATARES;

export const CLAVES_AVATAR = Object.keys(AVATARES) as ClaveAvatar[];

export function claveAvatar(clave?: string | null): ClaveAvatar {
  return clave && clave in AVATARES ? (clave as ClaveAvatar) : 'panda';
}
