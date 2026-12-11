using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services;
using Microsoft.Extensions.Logging.Abstractions;

namespace GoGroup.Tests;

/// <summary>Caché de 12 h y respaldo sin internet del convertidor de monedas (RF-21).</summary>
public class MonedaServiceTests
{
    private sealed class Reloj(DateTime inicio) : TimeProvider
    {
        public DateTime Ahora { get; set; } = inicio;
        public override DateTimeOffset GetUtcNow() => new(Ahora, TimeSpan.Zero);
    }

    private sealed class ExternosFalsos(Reloj reloj) : ITiposCambioExternos
    {
        public bool Falla { get; set; }
        public int Llamadas { get; private set; }
        public decimal Usd { get; set; } = 0.05m;

        public Task<TiposCambio> DescargarAsync(IReadOnlyCollection<string> monedas, CancellationToken ct = default)
        {
            Llamadas++;
            if (Falla) throw new HttpRequestException("Sin internet");
            var tasas = monedas.ToDictionary(m => m, m => m == "MXN" ? 1m : m == "USD" ? Usd : 0.1m);
            return Task.FromResult(new TiposCambio(DateOnly.FromDateTime(reloj.Ahora), reloj.Ahora, tasas));
        }
    }

    private sealed class GuardadosFalsos : ITiposCambioGuardados
    {
        public TiposCambio? Archivo { get; set; }
        public Task<TiposCambio?> LeerAsync(CancellationToken ct = default) => Task.FromResult(Archivo);
        public Task GuardarAsync(TiposCambio tipos, CancellationToken ct = default) { Archivo = tipos; return Task.CompletedTask; }
    }

    private static readonly DateTime Lunes = new(2026, 12, 7, 15, 0, 0, DateTimeKind.Utc);

    private static (MonedaService Servicio, Reloj Reloj, ExternosFalsos Externos, GuardadosFalsos Guardados) Crear()
    {
        var reloj = new Reloj(Lunes);
        var externos = new ExternosFalsos(reloj);
        var guardados = new GuardadosFalsos();
        return (new MonedaService(externos, guardados, reloj, NullLogger<MonedaService>.Instance), reloj, externos, guardados);
    }

    [Fact]
    public async Task DentroDe12Horas_NoVuelveADescargar_YDespuesSi()
    {
        var (servicio, reloj, externos, guardados) = Crear();

        var primero = await servicio.ObtenerAsync();
        reloj.Ahora = Lunes.AddHours(11);
        await servicio.ObtenerAsync();
        Assert.Equal(1, externos.Llamadas);

        reloj.Ahora = Lunes.AddHours(13);
        externos.Usd = 0.06m;
        var nuevo = await servicio.ObtenerAsync();

        Assert.Equal(2, externos.Llamadas);
        Assert.Equal(0.05m, primero.Tasas["USD"]);
        Assert.Equal(0.06m, nuevo.Tasas["USD"]);
        Assert.Equal(1m, nuevo.Tasas["MXN"]);
        Assert.Equal(["MXN", "USD", "EUR", "CAD", "GBP", "JPY"], nuevo.Tasas.Keys);
        Assert.False(nuevo.Desactualizado);
        Assert.Equal(reloj.Ahora, guardados.Archivo!.DescargadoEn);
    }

    [Fact]
    public async Task SinInternet_EntregaElUltimoGuardado_MarcadoComoDesactualizado()
    {
        var (servicio, reloj, externos, guardados) = Crear();
        // Un tipo de cambio descargado hace dos días (la API se reinició: solo queda el archivo).
        guardados.Archivo = new TiposCambio(new DateOnly(2026, 12, 5), Lunes.AddDays(-2), new Dictionary<string, decimal> { ["MXN"] = 1m, ["USD"] = 0.049m });
        externos.Falla = true;

        var r = await servicio.ObtenerAsync();

        Assert.True(r.Desactualizado);
        Assert.Equal(new DateOnly(2026, 12, 5), r.Fecha);
        Assert.Equal(Lunes.AddDays(-2), r.ActualizadoEn);
        Assert.Equal(0.049m, r.Tasas["USD"]);
    }

    [Fact]
    public async Task SinInternetYNuncaDescargado_Lanza503ConMensajeClaro()
    {
        var (servicio, _, externos, _) = Crear();
        externos.Falla = true;

        var ex = await Assert.ThrowsAsync<ServicioNoDisponibleException>(() => servicio.ObtenerAsync());

        Assert.Equal(CodigosError.TiposCambioNoDisponibles, ex.Codigo);
        Assert.Equal(System.Net.HttpStatusCode.ServiceUnavailable, ex.Status);
        Assert.Contains("internet", ex.Message);
    }

    [Fact]
    public async Task TrasUnaFalla_EsperaCincoMinutosAntesDeReintentar()
    {
        var (servicio, reloj, externos, _) = Crear();
        await servicio.ObtenerAsync();
        reloj.Ahora = Lunes.AddHours(13);
        externos.Falla = true;

        await servicio.ObtenerAsync();
        reloj.Ahora = reloj.Ahora.AddMinutes(2);
        var r = await servicio.ObtenerAsync();
        Assert.Equal(2, externos.Llamadas); // no hizo esperar 8 s a cada petición
        Assert.True(r.Desactualizado);

        reloj.Ahora = reloj.Ahora.AddMinutes(4);
        externos.Falla = false;
        var recuperado = await servicio.ObtenerAsync();
        Assert.Equal(3, externos.Llamadas);
        Assert.False(recuperado.Desactualizado);
    }

    [Fact]
    public async Task VariasPeticionesALaVez_DescarganUnaSolaVez()
    {
        var (servicio, _, externos, _) = Crear();

        await Task.WhenAll(Enumerable.Range(0, 10).Select(_ => Task.Run(() => servicio.ObtenerAsync())));

        Assert.Equal(1, externos.Llamadas);
    }
}
