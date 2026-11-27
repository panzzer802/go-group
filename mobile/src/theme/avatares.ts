/**
 * Avatares de animales predeterminados. La clave se guarda en Usuarios.AvatarAnimal
 * (VARCHAR(30)); el emoji y el color del anillo solo viven en la app.
 */
export const AVATARES = {
  panda: { emoji: '🐼', fondo: '#fcd34d', anillo: '#fbbf24', nombre: 'Panda' },
  zorro: { emoji: '🦊', fondo: '#fdba74', anillo: '#fb923c', nombre: 'Zorro' },
  koala: { emoji: '🐨', fondo: '#cbd5e1', anillo: '#94a3b8', nombre: 'Koala' },
  leon: { emoji: '🦁', fondo: '#fde68a', anillo: '#f59e0b', nombre: 'León' },
  rana: { emoji: '🐸', fondo: '#86efac', anillo: '#22c55e', nombre: 'Rana' },
  pinguino: { emoji: '🐧', fondo: '#bae6fd', anillo: '#38bdf8', nombre: 'Pingüino' },
  gato: { emoji: '🐱', fondo: '#fbcfe8', anillo: '#f472b6', nombre: 'Gato' },
  perro: { emoji: '🐶', fondo: '#e7e5e4', anillo: '#a8a29e', nombre: 'Perro' },
  buho: { emoji: '🦉', fondo: '#d6d3d1', anillo: '#a16207', nombre: 'Búho' },
  tigre: { emoji: '🐯', fondo: '#fed7aa', anillo: '#ea580c', nombre: 'Tigre' },
  conejo: { emoji: '🐰', fondo: '#f5f5f4', anillo: '#e879f9', nombre: 'Conejo' },
  ajolote: { emoji: '🦎', fondo: '#f9a8d4', anillo: '#ec4899', nombre: 'Ajolote' },
} as const;

export type ClaveAvatar = keyof typeof AVATARES;

export const CLAVES_AVATAR = Object.keys(AVATARES) as ClaveAvatar[];

export function obtenerAvatar(clave?: string | null) {
  if (clave && clave in AVATARES) return AVATARES[clave as ClaveAvatar];
  return AVATARES.panda;
}
