/**
 * Divide un monto en partes iguales al centavo, igual que CalculadoraBalance en el backend:
 * los centavos que sobran van a las primeras partes ($100 entre 3 = 33.34 + 33.33 + 33.33).
 * Sirve para mostrar "a cada uno le toca" antes de guardar.
 */
export function dividirEnPartesIguales(monto: number, partes: number): number[] {
  if (partes <= 0 || !Number.isFinite(monto)) return [];
  const centavos = Math.round(monto * 100);
  const base = Math.floor(centavos / partes);
  const sobrante = centavos - base * partes;
  return Array.from({ length: partes }, (_, i) => (base + (i < sobrante ? 1 : 0)) / 100);
}
