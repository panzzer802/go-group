using System.Diagnostics;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;
using Microsoft.Extensions.Logging.Abstractions;

namespace GoGroup.Tests;

/// <summary>Ubicación de las actividades y buscador de lugares (RF-18).</summary>
public class MapaItinerarioTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    private static async Task<(ItinerarioService Servicio, int ViajeId, int OrgId)> ViajeAsync()
    {
        var db = Fabrica.CrearDb();
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var viaje = await Fabrica.CrearViajeService(db).CrearAsync(org.Id,
            new CrearViajeRequest("Mazatlán", "Mazatlán, Sinaloa", TipoViaje.Individual, Inicio, Inicio.AddDays(2), null));
        return (new ItinerarioService(new ViajeRepository(db), new MiembroViajeRepository(db), new ItinerarioRepository(db), TimeProvider.System), viaje.Id, org.Id);
    }

    private static ActividadRequest Actividad(decimal? lat, decimal? lon) =>
        new("Faro", null, Inicio, new TimeOnly(7, 0), "El Faro", null, lat, lon);

    [Fact]
    public async Task Ubicacion_SeGuarda_SeRedondeaA6Decimales_YSePuedeQuitar()
    {
        var (servicio, viajeId, orgId) = await ViajeAsync();

        var a = await servicio.CrearActividadAsync(viajeId, orgId, Actividad(23.17760149m, -106.42748812m));
        Assert.Equal(23.177601m, a.Latitud);
        Assert.Equal(-106.427488m, a.Longitud);

        var sinUbicacion = await servicio.EditarActividadAsync(a.Id, orgId, Actividad(null, null));
        Assert.Null(sinUbicacion.Latitud);
        Assert.Null(sinUbicacion.Longitud);
    }

    [Fact]
    public async Task SoloLatitudOSoloLongitud_Lanza400()
    {
        var (servicio, viajeId, orgId) = await ViajeAsync();

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => servicio.CrearActividadAsync(viajeId, orgId, Actividad(23.18m, null)));
        Assert.Equal(CodigosError.UbicacionIncompleta, ex.Codigo);
        await Assert.ThrowsAsync<ValidacionException>(() => servicio.CrearActividadAsync(viajeId, orgId, Actividad(null, -106.4m)));
    }

    private sealed class NominatimFalso : ILugaresExternos
    {
        public List<string> Consultas { get; } = [];
        public bool Falla { get; set; }
        public Func<string, bool> SinResultados { get; set; } = _ => false;

        public Task<IReadOnlyList<LugarEncontrado>> BuscarAsync(string texto, int maximo, CancellationToken ct = default)
        {
            lock (Consultas) Consultas.Add(texto);
            if (Falla) throw new HttpRequestException("Sin internet");
            IReadOnlyList<LugarEncontrado> r = SinResultados(texto) ? [] : [new("El Faro de Mazatlán", $"{texto}, México", 23.177601m, -106.427488m)];
            return Task.FromResult(r);
        }
    }

    private static LugarService Lugares(NominatimFalso n) => new(n, TimeProvider.System, NullLogger<LugarService>.Instance);

    [Fact]
    public async Task Buscar_PrimeroCercaDelDestino_YLaSegundaVezSaleDeLaCache()
    {
        var n = new NominatimFalso();
        var servicio = Lugares(n);

        var r = await servicio.BuscarAsync("Faro", "Mazatlán, Sinaloa");
        await servicio.BuscarAsync("  faro ", "mazatlán, sinaloa");

        Assert.Equal("El Faro de Mazatlán", r.Single().Nombre);
        Assert.Equal(["Faro, Mazatlán, Sinaloa"], n.Consultas);
    }

    [Fact]
    public async Task SiCercaDelDestinoNoHayNada_BuscaEnCualquierParte()
    {
        var n = new NominatimFalso { SinResultados = t => t.Contains("Oaxaca") };

        var r = await Lugares(n).BuscarAsync("Torre Eiffel", "Oaxaca");

        Assert.Equal(["Torre Eiffel, Oaxaca", "Torre Eiffel"], n.Consultas);
        Assert.Single(r);
    }

    [Fact]
    public async Task RespetaElLimiteDeUnaPeticionPorSegundo()
    {
        var n = new NominatimFalso();
        var servicio = Lugares(n);
        var reloj = Stopwatch.StartNew();

        await Task.WhenAll(new[] { "Faro", "Malecón", "Acuario" }.Select(q => Task.Run(() => servicio.BuscarAsync(q, null))));

        Assert.Equal(3, n.Consultas.Count);
        Assert.True(reloj.Elapsed >= TimeSpan.FromSeconds(1.9), $"Tardó {reloj.Elapsed.TotalSeconds:F2} s; con 3 búsquedas deben pasar al menos 2 s.");
    }

    [Fact]
    public async Task TextoMuyCorto_Lanza400_YSinConexion_Lanza503ConMensajeClaro()
    {
        var n = new NominatimFalso { Falla = true };
        var servicio = Lugares(n);

        await Assert.ThrowsAsync<ValidacionException>(() => servicio.BuscarAsync("Fa", null));
        Assert.Empty(n.Consultas);

        var ex = await Assert.ThrowsAsync<ServicioNoDisponibleException>(() => servicio.BuscarAsync("Faro", null));
        Assert.Equal(CodigosError.LugaresNoDisponibles, ex.Codigo);
        Assert.Contains("toca el mapa", ex.Message);
    }

    /// <summary>El primer lugar tarda más que el tiempo límite de HttpClient; los demás responden.</summary>
    private sealed class NominatimLentoAlInicio : ILugaresExternos
    {
        private int _llamadas;

        public Task<IReadOnlyList<LugarEncontrado>> BuscarAsync(string texto, int maximo, CancellationToken ct = default)
        {
            if (Interlocked.Increment(ref _llamadas) == 1) throw new TaskCanceledException("Tiempo límite de HttpClient");
            IReadOnlyList<LugarEncontrado> r = [new("Acuario", texto, 23.2m, -106.4m)];
            return Task.FromResult(r);
        }
    }

    [Fact]
    public async Task Ubicar_SiNominatimTardaEnUnLugar_RegresaNull_YSigueConLosDemas()
    {
        var servicio = new LugarService(new NominatimLentoAlInicio(), TimeProvider.System, NullLogger<LugarService>.Instance);

        Assert.Null(await servicio.UbicarAsync("Faro", "Mazatlán"));
        Assert.NotNull(await servicio.UbicarAsync("Acuario", "Mazatlán"));
    }
}
