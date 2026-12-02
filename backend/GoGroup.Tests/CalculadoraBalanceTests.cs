using GoGroup.Api.Services;

namespace GoGroup.Tests;

/// <summary>Algoritmo de liquidación y reparto al centavo (OE-4, RNF-08).</summary>
public class CalculadoraBalanceTests
{
    [Theory]
    [InlineData("100", 3, new[] { "33.34", "33.33", "33.33" })]
    [InlineData("0.05", 2, new[] { "0.03", "0.02" })]
    [InlineData("1200", 4, new[] { "300", "300", "300", "300" })]
    public void DividirEnPartesIguales_SumaSiempreElMontoExacto(string monto, int partes, string[] esperado)
    {
        var resultado = CalculadoraBalance.DividirEnPartesIguales(decimal.Parse(monto), partes);

        Assert.Equal(esperado.Select(decimal.Parse), resultado);
        Assert.Equal(decimal.Parse(monto), resultado.Sum());
    }

    [Fact]
    public void CalcularTransferencias_EjemploDelDocumento_JesusLePagaAJose()
    {
        // José pagó $700 de una cena para los dos: Jesús le debe $350 (CU-03).
        var saldos = new Dictionary<int, decimal> { [1] = 350m, [2] = -350m };

        var t = Assert.Single(CalculadoraBalance.CalcularTransferencias(saldos));

        Assert.Equal(new Transferencia(De: 2, A: 1, Monto: 350m), t);
    }

    public static TheoryData<decimal[]> CasosDeSaldos => new()
    {
        new[] { 0m, 0m, 0m },
        new[] { 300m, -100m, -100m, -100m },
        new[] { 150.5m, 49.5m, -100m, -100m },
        new[] { 500m, 250m, -125.25m, -124.75m, -300m, -200m },
        new[] { 10m, 20m, 30m, 40m, -25m, -25m, -25m, -25m },
        new[] { 0.01m, -0.01m, 0m, 0m, 0m, 0m, 0m, 0m },
    };

    [Theory]
    [MemberData(nameof(CasosDeSaldos))]
    public void CalcularTransferencias_ComoMaximoNMenos1_YTodosQuedanEnCero(decimal[] valores)
    {
        var saldos = valores.Select((v, i) => (Id: i + 1, Saldo: v)).ToDictionary(x => x.Id, x => x.Saldo);

        var transferencias = CalculadoraBalance.CalcularTransferencias(saldos);

        Assert.True(transferencias.Count <= Math.Max(0, saldos.Count - 1));
        Assert.All(transferencias, t => Assert.True(t.Monto > 0 && t.De != t.A));
        // Aplicar las transferencias deja todos los saldos en cero.
        var final = new Dictionary<int, decimal>(saldos);
        foreach (var t in transferencias)
        {
            final[t.De] += t.Monto;
            final[t.A] -= t.Monto;
        }
        Assert.All(final.Values, v => Assert.Equal(0m, v));
    }
}
