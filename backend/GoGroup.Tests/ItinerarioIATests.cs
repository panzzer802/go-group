using System.Text.Json;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Data;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services;
using GoGroup.Api.Services.Interfaces;
using GoGroup.Tests.Utilidades;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace GoGroup.Tests;

/// <summary>Itinerario con IA (RF-23): validación de la respuesta, reintento, límite diario y errores claros.</summary>
public class ItinerarioIATests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    /// <summary>Modelo falso: entrega las respuestas en orden (la última se repite) y cuenta las llamadas.</summary>
    private sealed class ModeloFalso(params Func<string, Task<RespuestaModeloIA>>[] respuestas) : IModeloIA
    {
        public bool Configurado { get; init; } = true;
        public List<string> Mensajes { get; } = [];

        public Task<RespuestaModeloIA> GenerarJsonAsync(string sistema, string mensaje, IReadOnlyDictionary<string, JsonElement> esquema, int maxTokens, CancellationToken ct = default)
        {
            Mensajes.Add(mensaje);
            return respuestas[Math.Min(Mensajes.Count, respuestas.Length) - 1](mensaje);
        }
    }

    private sealed class LugaresFalsos(bool falla = false) : ILugarService
    {
        public List<string> Buscados { get; } = [];

        public Task<IReadOnlyList<LugarResponse>> BuscarAsync(string? texto, string? cerca, CancellationToken ct = default) =>
            Task.FromResult<IReadOnlyList<LugarResponse>>([]);

        public Task<LugarResponse?> UbicarAsync(string lugar, string destino, CancellationToken ct = default)
        {
            Buscados.Add(lugar);
            // Igual que el servicio real: si Nominatim falla, regresa null y no lanza.
            return Task.FromResult(falla || lugar != "El Faro" ? null : new LugarResponse("El Faro", "Mazatlán", 23.177601m, -106.427488m));
        }
    }

    private static Func<string, Task<RespuestaModeloIA>> Json(object propuesta, string motivo = "end_turn") =>
        _ => Task.FromResult(new RespuestaModeloIA(JsonSerializer.Serialize(propuesta), "claude-sonnet-5-5", 1200, 1800, motivo));

    private static object Actividad(string titulo, string? hora = "09:00", string? lugar = null, decimal? costo = 100) =>
        new { titulo, descripcion = "Descripción", hora, lugar, costoEstimado = costo };

    private static object Valida(DateOnly dia) => new
    {
        resumen = "Tres días de playa y cultura.",
        dias = new[]
        {
            new { fecha = dia.ToString("yyyy-MM-dd"), actividades = new[] { Actividad("Cena en el malecón", "20:00"), Actividad("Subir al faro", "07:00", "El Faro", 0) } },
        },
    };

    private static async Task<(GoGroupDbContext Db, int ViajeId, int OrgId)> ViajeAsync(int dias = 3)
    {
        var db = Fabrica.CrearDb();
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var viaje = await Fabrica.CrearViajeService(db).CrearAsync(org.Id,
            new CrearViajeRequest("Mazatlán", "Mazatlán, Sinaloa", TipoViaje.Individual, Inicio, Inicio.AddDays(dias - 1), 5000m));
        return (db, viaje.Id, org.Id);
    }

    private static ItinerarioIAService Crear(GoGroupDbContext db, IModeloIA modelo, ILugarService? lugares = null, int segundos = 60)
    {
        var ajustes = Options.Create(new AnthropicSettings { SegundosLimite = segundos, UsosPorDia = 5 });
        var usos = new UsosIAService(new UsoIARepository(db), modelo, ajustes, TimeProvider.System);
        return new ItinerarioIAService(new ViajeRepository(db), new MiembroViajeRepository(db), new ItinerarioRepository(db),
            usos, modelo, lugares ?? new LugaresFalsos(), ajustes, NullLogger<ItinerarioIAService>.Instance);
    }

    private static readonly ItinerarioIARequest Peticion = new([InteresViaje.Playa, InteresViaje.Comida], RitmoViaje.Tranquilo, "Sin mariscos, por favor");

    [Fact]
    public async Task PropuestaValida_SeOrdenaPorHora_SeUbica_YNoGuardaActividades()
    {
        var (db, viajeId, orgId) = await ViajeAsync();
        var lugares = new LugaresFalsos();
        var modelo = new ModeloFalso(Json(Valida(Inicio)));

        var r = await Crear(db, modelo, lugares).ProponerAsync(viajeId, orgId, Peticion);

        var dia = Assert.Single(r.Dias);
        Assert.Equal(["Subir al faro", "Cena en el malecón"], dia.Actividades.Select(a => a.Titulo));
        Assert.Equal(23.177601m, dia.Actividades[0].Latitud);
        Assert.Null(dia.Actividades[1].Latitud);
        Assert.Equal(["El Faro"], lugares.Buscados);
        Assert.Equal(4, r.UsosRestantes);
        Assert.Empty(await db.Actividades.ToListAsync()); // nada se guarda sin que el usuario confirme

        var uso = Assert.Single(await db.UsosIA.ToListAsync());
        Assert.Equal((1200, 1800), (uso.TokensEntrada, uso.TokensSalida));

        // El mensaje lleva los datos del viaje y lo que eligió el usuario.
        var mensaje = Assert.Single(modelo.Mensajes);
        Assert.Contains("Mazatlán, Sinaloa", mensaje);
        Assert.Contains("playa, comida", mensaje);
        Assert.Contains("entre 2 y 3 actividades", mensaje);
        Assert.Contains("5,000 MXN", mensaje);
        Assert.Contains("<comentario_del_usuario>Sin mariscos, por favor</comentario_del_usuario>", mensaje);
    }

    [Fact]
    public async Task RespuestaInvalida_ReintentaUnaVez_ConElMotivo()
    {
        var (db, viajeId, orgId) = await ViajeAsync();
        var fueraDeFechas = Valida(Inicio.AddDays(10));
        var modelo = new ModeloFalso(Json(fueraDeFechas), Json(Valida(Inicio)));

        var r = await Crear(db, modelo).ProponerAsync(viajeId, orgId, Peticion);

        Assert.Equal(2, modelo.Mensajes.Count);
        Assert.Contains("no fue válida (la fecha 2026-12-22 está fuera del rango", modelo.Mensajes[1]);
        Assert.Single(r.Dias);
        var uso = Assert.Single(await db.UsosIA.ToListAsync());
        Assert.Equal(2400, uso.TokensEntrada); // se suman los dos intentos
    }

    public static TheoryData<string, object> Invalidas => new()
    {
        { "hora", new { resumen = "x", dias = new[] { new { fecha = "2026-12-12", actividades = new[] { Actividad("Faro", "25:00") } } } } },
        { "fecha", new { resumen = "x", dias = new[] { new { fecha = "12/12/2026", actividades = new[] { Actividad("Faro") } } } } },
        { "máximo es 6", new { resumen = "x", dias = new[] { new { fecha = "2026-12-12", actividades = Enumerable.Range(1, 7).Select(i => Actividad($"Act {i}")).ToArray() } } } },
        { "costo", new { resumen = "x", dias = new[] { new { fecha = "2026-12-12", actividades = new[] { Actividad("Faro", costo: -5) } } } } },
        { "sin días", new { resumen = "x", dias = Array.Empty<object>() } },
    };

    [Theory]
    [MemberData(nameof(Invalidas))]
    public async Task DosRespuestasInvalidas_Lanzan503_YNoDescuentanElUso(string caso, object propuesta)
    {
        var (db, viajeId, orgId) = await ViajeAsync();
        var modelo = new ModeloFalso(Json(propuesta));

        var ex = await Assert.ThrowsAsync<ServicioNoDisponibleException>(() => Crear(db, modelo).ProponerAsync(viajeId, orgId, Peticion));

        Assert.Equal(CodigosError.IARespuestaInvalida, ex.Codigo);
        Assert.Equal(2, modelo.Mensajes.Count);
        Assert.Empty(await db.UsosIA.ToListAsync());
        Assert.False(string.IsNullOrEmpty(caso));
    }

    [Fact]
    public async Task JsonRoto_ORespuestaIncompleta_TambienSeReintentan()
    {
        var (db, viajeId, orgId) = await ViajeAsync();
        var roto = (Func<string, Task<RespuestaModeloIA>>)(_ => Task.FromResult(new RespuestaModeloIA("{\"dias\": [", "m", 10, 10, "end_turn")));
        var incompleta = Json(Valida(Inicio), "max_tokens");
        var modelo = new ModeloFalso(roto, incompleta);

        await Assert.ThrowsAsync<ServicioNoDisponibleException>(() => Crear(db, modelo).ProponerAsync(viajeId, orgId, Peticion));
        Assert.Contains("el JSON no es válido", modelo.Mensajes[1]);
    }

    [Fact]
    public async Task SextaGeneracionDelDia_Lanza429_SinLlamarALaIA()
    {
        var (db, viajeId, orgId) = await ViajeAsync();
        var modelo = new ModeloFalso(Json(Valida(Inicio)));
        var servicio = Crear(db, modelo);

        for (var i = 0; i < 5; i++) await servicio.ProponerAsync(viajeId, orgId, Peticion);
        var ex = await Assert.ThrowsAsync<LimiteExcedidoException>(() => servicio.ProponerAsync(viajeId, orgId, Peticion));

        Assert.Equal(CodigosError.LimiteIAAlcanzado, ex.Codigo);
        Assert.Equal(System.Net.HttpStatusCode.TooManyRequests, ex.Status);
        Assert.Equal(5, modelo.Mensajes.Count);
    }

    [Fact]
    public async Task SinClave_Lanza503Claro_YNoCuentaUso()
    {
        var (db, viajeId, orgId) = await ViajeAsync();
        var modelo = new ModeloFalso(Json(Valida(Inicio))) { Configurado = false };

        var ex = await Assert.ThrowsAsync<ServicioNoDisponibleException>(() => Crear(db, modelo).ProponerAsync(viajeId, orgId, Peticion));

        Assert.Equal(CodigosError.IANoConfigurada, ex.Codigo);
        Assert.Contains("Anthropic:ApiKey", ex.Message);
        Assert.Empty(modelo.Mensajes);
    }

    [Fact]
    public async Task SiLaIANoResponde_OTarda_Lanza503_YNoDescuentaElUso()
    {
        var (db, viajeId, orgId) = await ViajeAsync();
        var sinRed = new ModeloFalso(_ => throw new HttpRequestException("Sin internet"));
        var lentaConToken = new ModeloLento();

        var ex1 = await Assert.ThrowsAsync<ServicioNoDisponibleException>(() => Crear(db, sinRed).ProponerAsync(viajeId, orgId, Peticion));
        var ex2 = await Assert.ThrowsAsync<ServicioNoDisponibleException>(() => Crear(db, lentaConToken, segundos: 1).ProponerAsync(viajeId, orgId, Peticion));

        Assert.Equal(CodigosError.IANoDisponible, ex1.Codigo);
        Assert.Equal(CodigosError.IANoDisponible, ex2.Codigo);
        Assert.Contains("más de 1 segundos", ex2.Message);
        Assert.Empty(await db.UsosIA.ToListAsync());
    }

    /// <summary>Respeta el token de cancelación, como el SDK real.</summary>
    private sealed class ModeloLento : IModeloIA
    {
        public bool Configurado => true;

        public async Task<RespuestaModeloIA> GenerarJsonAsync(string sistema, string mensaje, IReadOnlyDictionary<string, JsonElement> esquema, int maxTokens, CancellationToken ct = default)
        {
            await Task.Delay(TimeSpan.FromSeconds(30), ct);
            throw new InvalidOperationException("No debió llegar aquí.");
        }
    }

    [Fact]
    public async Task QuienNoEsIntegrante_Recibe403_YDesdeFueraDelViaje_400()
    {
        var (db, viajeId, orgId) = await ViajeAsync();
        var ajeno = await Fabrica.CrearUsuarioAsync(db, "Ajeno");
        var modelo = new ModeloFalso(Json(Valida(Inicio)));
        var servicio = Crear(db, modelo);

        await Assert.ThrowsAsync<ProhibidoException>(() => servicio.ProponerAsync(viajeId, ajeno.Id, Peticion));
        var ex = await Assert.ThrowsAsync<ValidacionException>(() => servicio.ProponerAsync(viajeId, orgId, Peticion with { Desde = Inicio.AddDays(-1) }));
        Assert.Equal(CodigosError.FechaFueraDelViaje, ex.Codigo);
        Assert.Empty(modelo.Mensajes);
    }

    [Fact]
    public async Task ViajeLargo_SeProponenComoMaximo7Dias_DesdeElDiaElegido()
    {
        var (db, viajeId, orgId) = await ViajeAsync(dias: 20);
        var desde = Inicio.AddDays(5);
        var modelo = new ModeloFalso(Json(Valida(desde)));

        var r = await Crear(db, modelo).ProponerAsync(viajeId, orgId, Peticion with { Desde = desde });

        Assert.Equal((desde, desde.AddDays(6)), (r.Desde, r.Hasta));
        Assert.Contains($"Días a planear: del {desde:yyyy-MM-dd} al {desde.AddDays(6):yyyy-MM-dd}", modelo.Mensajes[0]);
    }

    [Fact]
    public async Task SiNominatimFalla_LaPropuestaSaleIgual_SinCoordenadas()
    {
        var (db, viajeId, orgId) = await ViajeAsync();

        var r = await Crear(db, new ModeloFalso(Json(Valida(Inicio))), new LugaresFalsos(falla: true)).ProponerAsync(viajeId, orgId, Peticion);

        Assert.All(r.Dias.SelectMany(d => d.Actividades), a => Assert.Null(a.Latitud));
    }
}
