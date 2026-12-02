namespace GoGroup.Api.Services;

/// <summary>Transferencia calculada: el usuario <c>De</c> le paga <c>Monto</c> al usuario <c>A</c>.</summary>
public readonly record struct Transferencia(int De, int A, decimal Monto);

/// <summary>
/// Cálculos de dinero sin acceso a datos (funciones puras, fáciles de probar).
/// Todo usa <see cref="decimal"/> y se redondea a centavos (RNF-08).
/// </summary>
public static class CalculadoraBalance
{
    /// <summary>
    /// Divide <paramref name="monto"/> en <paramref name="partes"/> montos de centavos exactos.
    /// Los centavos que sobran se reparten de uno en uno a las primeras partes, así la suma
    /// siempre es igual al monto: $100 entre 3 = 33.34 + 33.33 + 33.33.
    /// </summary>
    public static IReadOnlyList<decimal> DividirEnPartesIguales(decimal monto, int partes)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(partes);
        var centavos = (long)decimal.Round(monto * 100m, 0, MidpointRounding.AwayFromZero);
        var baseCentavos = centavos / partes;
        var sobrante = centavos % partes;
        return Enumerable.Range(0, partes)
            .Select(i => (baseCentavos + (i < sobrante ? 1 : 0)) / 100m)
            .ToList();
    }

    /// <summary>
    /// Algoritmo de liquidación (CU-03): empareja al que más debe con al que más le deben,
    /// transfiere el menor de los dos montos y repite hasta dejar los saldos en cero.
    /// En cada paso al menos un saldo queda en cero, por lo que con n personas se generan
    /// como máximo n − 1 transferencias (OE-4).
    /// </summary>
    /// <param name="saldos">Usuario → saldo (positivo = le deben; negativo = debe). La suma debe ser 0.</param>
    public static IReadOnlyList<Transferencia> CalcularTransferencias(IReadOnlyDictionary<int, decimal> saldos)
    {
        // Orden estable (monto y después id) para que el resultado sea siempre el mismo.
        var deudores = saldos.Where(s => s.Value < 0)
            .Select(s => (Id: s.Key, Monto: -s.Value))
            .OrderByDescending(s => s.Monto).ThenBy(s => s.Id).ToList();
        var acreedores = saldos.Where(s => s.Value > 0)
            .Select(s => (Id: s.Key, Monto: s.Value))
            .OrderByDescending(s => s.Monto).ThenBy(s => s.Id).ToList();

        var resultado = new List<Transferencia>();
        while (deudores.Count > 0 && acreedores.Count > 0)
        {
            var deudor = deudores[0];
            var acreedor = acreedores[0];
            var monto = Math.Min(deudor.Monto, acreedor.Monto);
            resultado.Add(new Transferencia(deudor.Id, acreedor.Id, monto));

            deudores.RemoveAt(0);
            acreedores.RemoveAt(0);
            if (deudor.Monto - monto > 0) Insertar(deudores, (deudor.Id, deudor.Monto - monto));
            if (acreedor.Monto - monto > 0) Insertar(acreedores, (acreedor.Id, acreedor.Monto - monto));
        }
        return resultado;
    }

    /// <summary>Inserta manteniendo el orden de mayor a menor monto.</summary>
    private static void Insertar(List<(int Id, decimal Monto)> lista, (int Id, decimal Monto) item)
    {
        var i = lista.FindIndex(x => x.Monto < item.Monto || (x.Monto == item.Monto && x.Id > item.Id));
        lista.Insert(i < 0 ? lista.Count : i, item);
    }
}
