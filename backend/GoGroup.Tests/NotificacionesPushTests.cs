using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Data;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services;
using GoGroup.Api.Services.Interfaces;
using GoGroup.Tests.Utilidades;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace GoGroup.Tests;

/// <summary>Notificaciones push (RF-19): registro del token, avisos de los 4 eventos y envío en segundo plano.</summary>
public class NotificacionesPushTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);
    private const string TokenAna = "ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]";
    private const string TokenLuis = "ExponentPushToken[llllllllllllllllllllll]";
    private const string TokenJose = "ExponentPushToken[jjjjjjjjjjjjjjjjjjjjjj]";

    /// <summary>Guarda los avisos en una lista en lugar de enviarlos.</summary>
    private sealed class AvisosFalsos : IAvisosPush
    {
        public List<AvisoPush> Lista { get; } = [];
        public void Encolar(AvisoPush aviso) => Lista.Add(aviso);
    }

    private static async Task<(GoGroupDbContext Db, int ViajeId, int JoseId, int AnaId, int LuisId)> GrupoAsync()
    {
        var db = Fabrica.CrearDb();
        var viajes = Fabrica.CrearViajeService(db);
        var jose = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var ana = await Fabrica.CrearUsuarioAsync(db, "Ana");
        var luis = await Fabrica.CrearUsuarioAsync(db, "Luis");
        var viaje = await viajes.CrearAsync(jose.Id, new CrearViajeRequest("Mazatlán", "Mazatlán, Sinaloa", TipoViaje.Grupal, Inicio, Inicio.AddDays(2), null));
        await viajes.UnirseAsync(ana.Id, viaje.CodigoInvitacion!);
        await viajes.UnirseAsync(luis.Id, viaje.CodigoInvitacion!);
        return (db, viaje.Id, jose.Id, ana.Id, luis.Id);
    }

    // ---------- Registro del token ----------

    [Fact]
    public async Task Token_SeRegistra_PasaAOtroUsuarioEnElMismoCelular_YSeQuita()
    {
        var (db, _, joseId, anaId, _) = await GrupoAsync();
        var servicio = new PushService(new TokenPushRepository(db), TimeProvider.System);

        await servicio.RegistrarAsync(joseId, TokenAna);
        await servicio.RegistrarAsync(joseId, TokenAna); // repetido: no duplica
        Assert.Equal(joseId, (await db.TokensPush.SingleAsync()).UsuarioId);

        await servicio.RegistrarAsync(anaId, TokenAna); // Ana inicia sesión en ese celular
        Assert.Equal(anaId, (await db.TokensPush.SingleAsync()).UsuarioId);

        await servicio.QuitarAsync(joseId, TokenAna); // Jose ya no es dueño: no borra
        Assert.Single(await db.TokensPush.ToListAsync());
        await servicio.QuitarAsync(anaId, TokenAna);
        Assert.Empty(await db.TokensPush.ToListAsync());
    }

    [Theory]
    [InlineData("")]
    [InlineData("abc")]
    [InlineData("ExponentPushToken[]")]
    [InlineData("fcm:AAAAAAAAAAAAAAAAAAAAAAA")]
    public async Task TokenConFormatoInvalido_Lanza400(string token)
    {
        var (db, _, joseId, _, _) = await GrupoAsync();
        var ex = await Assert.ThrowsAsync<ValidacionException>(() => new PushService(new TokenPushRepository(db), TimeProvider.System).RegistrarAsync(joseId, token));
        Assert.Equal(CodigosError.TokenPushInvalido, ex.Codigo);
    }

    // ---------- Los 4 eventos ----------

    [Fact]
    public async Task PaseDeLista_AvisaATodosMenosAQuienLoLanza()
    {
        var (db, viajeId, joseId, _, _) = await GrupoAsync();
        var avisos = new AvisosFalsos();

        await new PaseListaService(new ViajeRepository(db), new MiembroViajeRepository(db), new PaseListaRepository(db), TimeProvider.System, avisos)
            .LanzarAsync(viajeId, joseId, new LanzarPaseRequest("Nos vamos al faro"));

        var a = Assert.Single(avisos.Lista);
        Assert.Equal((viajeId, joseId, (IReadOnlyCollection<int>?)null), (a.ViajeId, a.Excluir, a.Solo));
        Assert.Equal("Pase de lista · Mazatlán", a.Titulo);
        Assert.StartsWith("Nos vamos al faro", a.Cuerpo);
        Assert.Equal("pase", a.Datos["tipo"]);
    }

    [Fact]
    public async Task Votacion_AvisaATodosMenosAQuienLaCrea()
    {
        var (db, viajeId, joseId, _, _) = await GrupoAsync();
        var avisos = new AvisosFalsos();

        await new VotacionService(new ViajeRepository(db), new MiembroViajeRepository(db), new VotacionRepository(db), TimeProvider.System, avisos)
            .CrearAsync(viajeId, joseId, new CrearVotacionRequest("¿A dónde cenamos?", ["Tacos", "Mariscos"]));

        var a = Assert.Single(avisos.Lista);
        Assert.Equal(joseId, a.Excluir);
        Assert.Equal("¿A dónde cenamos?", a.Cuerpo);
        Assert.Equal("votacion", a.Datos["tipo"]);
    }

    [Fact]
    public async Task Gasto_AvisaSoloALosParticipantes_YNoAQuienLoRegistra()
    {
        var (db, viajeId, joseId, anaId, _) = await GrupoAsync();
        var avisos = new AvisosFalsos();

        await new GastoService(new ViajeRepository(db), new MiembroViajeRepository(db), new GastoRepository(db), TimeProvider.System, avisos)
            .CrearAsync(viajeId, joseId, new GastoRequest("Cena", 900m, CategoriaGasto.Comida, joseId, [joseId, anaId], null));

        var a = Assert.Single(avisos.Lista);
        Assert.Equal(joseId, a.Excluir);
        Assert.Equal([joseId, anaId], a.Solo!.Order());
        Assert.Contains("Jose pagó Cena: $900.00", a.Cuerpo);
    }

    [Fact]
    public async Task Gasto_EnViajeIndividual_NoAvisa()
    {
        var db = Fabrica.CrearDb();
        var jose = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var viaje = await Fabrica.CrearViajeService(db).CrearAsync(jose.Id, new CrearViajeRequest("Solo", "Oaxaca", TipoViaje.Individual, Inicio, Inicio, null));
        var avisos = new AvisosFalsos();

        await new GastoService(new ViajeRepository(db), new MiembroViajeRepository(db), new GastoRepository(db), TimeProvider.System, avisos)
            .CrearAsync(viaje.Id, jose.Id, new GastoRequest("Café", 50m, CategoriaGasto.Comida, jose.Id, [jose.Id], null));

        Assert.Empty(avisos.Lista);
    }

    [Fact]
    public async Task AportacionConfirmada_AvisaSoloAQuienAporto()
    {
        var (db, viajeId, joseId, anaId, _) = await GrupoAsync();
        var aportacion = new Aportacion { ViajeId = viajeId, UsuarioId = anaId, Monto = 500m, Fecha = DateTime.UtcNow };
        db.Aportaciones.Add(aportacion);
        await db.SaveChangesAsync();
        var avisos = new AvisosFalsos();

        await new AportacionService(new ViajeRepository(db), new MiembroViajeRepository(db), new AportacionRepository(db), new AlmacenamientoFalso(), TimeProvider.System, avisos)
            .ConfirmarAsync(aportacion.Id, joseId);

        var a = Assert.Single(avisos.Lista);
        Assert.Equal([anaId], a.Solo!);
        Assert.Contains("$500.00", a.Cuerpo);
    }

    // ---------- Envío en segundo plano ----------

    private sealed class ExpoFalso(params string[] invalidos) : IServicioPushExterno
    {
        public List<MensajePush> Enviados { get; } = [];
        public bool Falla { get; init; }
        public int Intentos;

        public Task<IReadOnlyList<string>> EnviarAsync(IReadOnlyList<MensajePush> mensajes, CancellationToken ct = default)
        {
            Interlocked.Increment(ref Intentos);
            if (Falla) throw new HttpRequestException("Sin internet");
            Enviados.AddRange(mensajes);
            return Task.FromResult<IReadOnlyList<string>>(invalidos);
        }
    }

    private static EnviadorPush Enviador(GoGroupDbContext db, ExpoFalso expo, FilaAvisosPush? fila = null)
    {
        var servicios = new ServiceCollection()
            .AddSingleton(db)
            .AddScoped<ITokenPushRepository>(_ => new TokenPushRepository(db))
            .AddSingleton<IServicioPushExterno>(expo)
            .BuildServiceProvider();
        return new EnviadorPush(fila ?? new FilaAvisosPush(), servicios.GetRequiredService<IServiceScopeFactory>(),
            Options.Create(new PushSettings()), NullLogger<EnviadorPush>.Instance);
    }

    [Fact]
    public async Task Envio_LlegaALosIntegrantesIndicados_YBorraLosTokensDadosDeBaja()
    {
        var (db, viajeId, joseId, anaId, luisId) = await GrupoAsync();
        var push = new PushService(new TokenPushRepository(db), TimeProvider.System);
        await push.RegistrarAsync(joseId, TokenJose);
        await push.RegistrarAsync(anaId, TokenAna);
        await push.RegistrarAsync(luisId, TokenLuis);
        var ajeno = await Fabrica.CrearUsuarioAsync(db, "Ajeno");
        await push.RegistrarAsync(ajeno.Id, "ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]");
        var expo = new ExpoFalso(TokenLuis); // Luis desinstaló la app

        await Enviador(db, expo).EnviarAsync(new AvisoPush(viajeId, "T", "C", new Dictionary<string, string>(), Excluir: joseId), default);

        Assert.Equal([TokenAna, TokenLuis], expo.Enviados.Select(m => m.Para).Order());
        Assert.DoesNotContain(TokenLuis, db.TokensPush.Select(t => t.Token));
        Assert.Contains(TokenJose, db.TokensPush.Select(t => t.Token));
    }

    [Fact]
    public async Task SiExpoFalla_ElEnviadorSigueConLosDemas_YLaFilaNuncaBloquea()
    {
        var (db, viajeId, _, anaId, _) = await GrupoAsync();
        await new PushService(new TokenPushRepository(db), TimeProvider.System).RegistrarAsync(anaId, TokenAna);
        var fila = new FilaAvisosPush();
        var expo = new ExpoFalso { Falla = true };

        // Encolar el doble de la capacidad no espera ni lanza: se descartan los más viejos.
        for (var i = 0; i < 2000; i++) fila.Encolar(new AvisoPush(viajeId, "T", "C", new Dictionary<string, string>()));
        Assert.Equal(1000, fila.Lector.Count);

        var enviador = Enviador(db, expo, fila);
        await enviador.StartAsync(default);
        var limite = DateTime.UtcNow.AddSeconds(20);
        while (fila.Lector.Count > 0 && DateTime.UtcNow < limite) await Task.Delay(20);
        await enviador.StopAsync(default);

        // Cada aviso falló, y aun así el enviador siguió con el siguiente.
        Assert.Equal(0, fila.Lector.Count);
        Assert.True(expo.Intentos >= 999, $"Solo hubo {expo.Intentos} intentos.");
    }
}
