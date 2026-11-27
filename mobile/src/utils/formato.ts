import { differenceInCalendarDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

/** Convierte 'yyyy-MM-dd' en Date local (sin desfase de zona horaria). */
export function fechaDesdeApi(fecha: string): Date {
  return parseISO(fecha.slice(0, 10));
}

/** Convierte Date en 'yyyy-MM-dd' para enviarlo a la API (columna DATE). */
export function fechaParaApi(fecha: Date): string {
  return format(fecha, 'yyyy-MM-dd');
}

/** "12–14 dic" o "28 dic – 3 ene". */
export function rangoFechas(inicio: string, fin: string): string {
  const a = fechaDesdeApi(inicio);
  const b = fechaDesdeApi(fin);
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) {
    return `${format(a, 'd')}–${format(b, 'd MMM', { locale: es })}`;
  }
  return `${format(a, 'd MMM', { locale: es })} – ${format(b, 'd MMM', { locale: es })}`;
}

export function fechaLarga(fecha: Date | string): string {
  const d = typeof fecha === 'string' ? fechaDesdeApi(fecha) : fecha;
  return format(d, "EEE d 'de' MMMM yyyy", { locale: es });
}

export function duracionDias(inicio: string, fin: string): number {
  return differenceInCalendarDays(fechaDesdeApi(fin), fechaDesdeApi(inicio)) + 1;
}

const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 2 });

/** Montos en pesos mexicanos (RNF-05). */
export function pesos(monto: number | null | undefined): string {
  if (monto === null || monto === undefined) return 'Sin presupuesto';
  return moneda.format(monto);
}

const EMOJIS_DESTINO: [RegExp, string][] = [
  [/playa|mazatl|canc|vallarta|tulum|huatulco|los cabos|acapulco|holbox|bacalar|puerto/i, '🏖️'],
  [/barranca|sierra|monta|nevado|bosque|chiapas|cañ[oó]n/i, '🏔️'],
  [/cdmx|ciudad de m|guanajuato|quer[eé]taro|puebla|oaxaca|morelia|zacatecas|m[eé]rida/i, '🏛️'],
  [/pueblo|tequila|san miguel|taxco|real de catorce/i, '🌵'],
];

/** Emoji decorativo según el destino (solo visual). */
export function emojiDestino(destino: string): string {
  for (const [regex, emoji] of EMOJIS_DESTINO) if (regex.test(destino)) return emoji;
  return '🧳';
}

export function iniciales(nombre: string): string {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}
