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

/**
 * Accesorios del avatar (RF-03). La clave se guarda en Usuarios.AvatarAccesorios separada por
 * comas y es la misma que valida el backend (UsuarioService.ZonaDeAccesorio). Máximo uno por zona.
 */
export const ACCESORIOS = {
  gorra: { nombre: 'Gorra', zona: 'cabeza' },
  sombrero: { nombre: 'Sombrero', zona: 'cabeza' },
  audifonos: { nombre: 'Audífonos', zona: 'cabeza' },
  lentes: { nombre: 'Lentes de sol', zona: 'ojos' },
  bufanda: { nombre: 'Bufanda', zona: 'cuello' },
  mono: { nombre: 'Moño', zona: 'cuello' },
} as const;

export type ClaveAccesorio = keyof typeof ACCESORIOS;
export type ZonaAccesorio = (typeof ACCESORIOS)[ClaveAccesorio]['zona'];

export const CLAVES_ACCESORIO = Object.keys(ACCESORIOS) as ClaveAccesorio[];

/** Orden de dibujo: primero el cuello, luego los ojos y al final la cabeza (queda encima). */
const ORDEN_ZONA: Record<ZonaAccesorio, number> = { cuello: 0, ojos: 1, cabeza: 2 };

export function ordenarAccesorios(claves: readonly string[] | null | undefined): ClaveAccesorio[] {
  return (claves ?? [])
    .filter((c): c is ClaveAccesorio => c in ACCESORIOS)
    .sort((a, b) => ORDEN_ZONA[ACCESORIOS[a].zona] - ORDEN_ZONA[ACCESORIOS[b].zona]);
}

/** Pone o quita un accesorio; al ponerlo, quita el que hubiera en la misma zona. */
export function alternarAccesorio(actuales: readonly string[], clave: ClaveAccesorio): ClaveAccesorio[] {
  const lista = ordenarAccesorios(actuales);
  if (lista.includes(clave)) return lista.filter((c) => c !== clave);
  return [...lista.filter((c) => ACCESORIOS[c].zona !== ACCESORIOS[clave].zona), clave];
}
