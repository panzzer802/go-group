/** Monedas del convertidor (RF-21), en el orden en que se muestran. */
export const MONEDAS = ['MXN', 'USD', 'EUR', 'CAD', 'GBP', 'JPY'] as const;
export type Moneda = (typeof MONEDAS)[number];

export const NOMBRE_MONEDA: Record<Moneda, string> = {
  MXN: 'Peso mexicano',
  USD: 'Dólar estadounidense',
  EUR: 'Euro',
  CAD: 'Dólar canadiense',
  GBP: 'Libra esterlina',
  JPY: 'Yen japonés',
};

/** Tasas con base MXN (1 MXN = tasas[X]). De A a B: monto × tasas[B] ÷ tasas[A]. */
export function convertir(monto: number, de: Moneda, a: Moneda, tasas: Record<string, number>): number | null {
  const td = tasas[de];
  const ta = tasas[a];
  if (!td || !ta) return null;
  return (monto * ta) / td;
}

const formatos = new Map<Moneda, Intl.NumberFormat>();

/** "$1,234.50 USD" con los decimales de cada moneda (el yen no usa centavos). */
export function formatoMoneda(monto: number, m: Moneda): string {
  let f = formatos.get(m);
  if (!f) {
    const decimales = m === 'JPY' ? 0 : 2;
    f = new Intl.NumberFormat('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
    formatos.set(m, f);
  }
  return `${f.format(monto)} ${m}`;
}

/** Texto del campo a número ("12,5" también vale); null si no es un monto válido. */
export function textoAMonto(texto: string): number | null {
  const limpio = texto.trim().replace(',', '.');
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(limpio)) return null;
  return Number(limpio);
}
