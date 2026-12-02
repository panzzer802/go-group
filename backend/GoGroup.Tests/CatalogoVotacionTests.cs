using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Data;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>Catálogo (RF-14) y votaciones (RF-12).</summary>
public class CatalogoVotacionTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    // ---------- Catálogo ----------

    private static CatalogoService Catalogo(GoGroupDbContext db) => new(new CatalogoRepository(db), Fabrica.CrearViajeService(db));

    private static async Task<PlantillaCatalogo> PlantillaAsync(GoGroupDbContext db, string titulo, byte dias, byte min, byte max, bool activa = true)
    {
        var p = new PlantillaCatalogo
        {
            Titulo = titulo, Destino = $"{titulo}, México", DuracionDias = dias, PersonasMin = min, PersonasMax = max,
            CostoEstimadoPorPersona = 1000m * dias, Activa = activa,
        };
        for (byte d = 1; d <= dias; d++)
            p.Actividades.Add(new ActividadPlantilla { Dia = d, Hora = new TimeOnly(10, 0), Titulo = $"Actividad del día {d}", CostoEstimado = 100m });
        db.PlantillasCatalogo.Add(p);
        await db.SaveChangesAsync();
        return p;
    }

    [Fact]
    public async Task ListarCatalogo_FiltraPorPersonasYDias_YOcultaInactivas()
    {
        await using var db = Fabrica.CrearDb();
        await PlantillaAsync(db, "Mazatlán", 4, 4, 8);
        await PlantillaAsync(db, "Creel", 5, 1, 6);
        await PlantillaAsync(db, "CDMX", 3, 2, 8);
        await PlantillaAsync(db, "Oculta", 3, 1, 8, activa: false);

        var dosPersonasHasta4Dias = await Catalogo(db).ListarAsync(personas: 2, diasMin: null, diasMax: 4);
        var todas = await Catalogo(db).ListarAsync(null, null, null);

        Assert.Equal(["CDMX"], dosPersonasHasta4Dias.Select(p => p.Titulo));
        Assert.Equal(3, todas.Count);
        Assert.DoesNotContain(todas, p => p.Titulo == "Oculta");
    }

    [Fact]
    public async Task UsarPlantilla_CreaViajeConFechasPresupuestoYActividadesPorDia()
    {
        await using var db = Fabrica.CrearDb();
        var p = await PlantillaAsync(db, "Mazatlán", 4, 4, 8);
        var yo = await Fabrica.CrearUsuarioAsync(db, "Jose");

        var viaje = await Catalogo(db).UsarAsync(p.Id, yo.Id, new UsarPlantillaRequest(null, TipoViaje.Grupal, Inicio));

        Assert.Equal("Mazatlán", viaje.Nombre);
        Assert.Equal(Inicio.AddDays(3), viaje.FechaFin);
        Assert.Equal(4000m, viaje.PresupuestoPorPersona);
        Assert.Equal(RolEnViaje.Organizador, viaje.MiRol);
        Assert.NotNull(viaje.CodigoInvitacion);
        var actividades = db.Actividades.Where(a => a.ViajeId == viaje.Id).OrderBy(a => a.Fecha).ToList();
        Assert.Equal([Inicio, Inicio.AddDays(1), Inicio.AddDays(2), Inicio.AddDays(3)], actividades.Select(a => a.Fecha));
        Assert.Equal(p.Id, db.Viajes.Single(v => v.Id == viaje.Id).PlantillaId);
    }

    [Fact]
    public async Task UsarPlantilla_Inactiva_LanzaNoEncontrada404()
    {
        await using var db = Fabrica.CrearDb();
        var p = await PlantillaAsync(db, "Oculta", 3, 1, 8, activa: false);
        var yo = await Fabrica.CrearUsuarioAsync(db, "Jose");

        var ex = await Assert.ThrowsAsync<NoEncontradoException>(() =>
            Catalogo(db).UsarAsync(p.Id, yo.Id, new UsarPlantillaRequest(null, TipoViaje.Individual, Inicio)));

        Assert.Equal(CodigosError.PlantillaNoEncontrada, ex.Codigo);
        Assert.Empty(db.Viajes);
    }

    // ---------- Votaciones ----------

    private static VotacionService Votaciones(GoGroupDbContext db) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new VotacionRepository(db), TimeProvider.System);

    private static async Task<(int ViajeId, int Org, int Part)> ViajeConDosAsync(GoGroupDbContext db, TipoViaje tipo = TipoViaje.Grupal)
    {
        var viajes = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var part = await Fabrica.CrearUsuarioAsync(db, "Jesus");
        var viaje = await viajes.CrearAsync(org.Id, new CrearViajeRequest("Mazatlán", "Mazatlán, Sinaloa", tipo, Inicio, Inicio.AddDays(2), null));
        if (tipo == TipoViaje.Grupal) await viajes.UnirseAsync(part.Id, viaje.CodigoInvitacion!);
        return (viaje.Id, org.Id, part.Id);
    }

    private static CrearVotacionRequest Pregunta(params string[] opciones) => new("¿A dónde cenamos?", opciones);

    [Fact]
    public async Task CrearVotacion_Participante_LanzaSoloOrganizador403()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, _, part) = await ViajeConDosAsync(db);

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() => Votaciones(db).CrearAsync(viajeId, part, Pregunta("Tacos", "Mariscos")));

        Assert.Equal(CodigosError.SoloOrganizador, ex.Codigo);
    }

    [Theory]
    [InlineData("Solo una")]
    [InlineData("Tacos|tacos")]
    [InlineData("1|2|3|4|5|6|7|8|9")]
    public async Task CrearVotacion_OpcionesInvalidas_LanzaOpcionInvalida400(string lista)
    {
        var opciones = lista.Split('|');
        await using var db = Fabrica.CrearDb();
        var (viajeId, org, _) = await ViajeConDosAsync(db);

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => Votaciones(db).CrearAsync(viajeId, org, Pregunta(opciones)));

        Assert.Equal(CodigosError.OpcionInvalida, ex.Codigo);
    }

    [Fact]
    public async Task Votar_UnaSolaVezPorPersona_YNoEnVotacionCerrada()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, org, part) = await ViajeConDosAsync(db);
        var servicio = Votaciones(db);
        var v = await servicio.CrearAsync(viajeId, org, Pregunta("Tacos", "Mariscos"));
        var mariscos = v.Opciones[1].Id;

        var tras = await servicio.VotarAsync(v.Id, part, new VotarRequest(mariscos));
        Assert.Equal(mariscos, tras.MiVotoOpcionId);
        Assert.Equal(1, tras.Opciones[1].Votos);

        var doble = await Assert.ThrowsAsync<ConflictoException>(() => servicio.VotarAsync(v.Id, part, new VotarRequest(v.Opciones[0].Id)));
        Assert.Equal(CodigosError.YaVoto, doble.Codigo);

        await servicio.CerrarAsync(v.Id, org);
        var cerrada = await Assert.ThrowsAsync<ConflictoException>(() => servicio.VotarAsync(v.Id, org, new VotarRequest(mariscos)));
        Assert.Equal(CodigosError.VotacionCerrada, cerrada.Codigo);
        Assert.Equal(1, db.Votos.Count());
    }

    [Fact]
    public async Task Votar_OpcionDeOtraVotacion_LanzaOpcionInvalida400()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, org, part) = await ViajeConDosAsync(db);
        var servicio = Votaciones(db);
        var cena = await servicio.CrearAsync(viajeId, org, Pregunta("Tacos", "Mariscos"));
        var playa = await servicio.CrearAsync(viajeId, org, new CrearVotacionRequest("¿Qué playa?", ["Olas Altas", "Isla de la Piedra"]));

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => servicio.VotarAsync(cena.Id, part, new VotarRequest(playa.Opciones[0].Id)));

        Assert.Equal(CodigosError.OpcionInvalida, ex.Codigo);
    }

    [Fact]
    public async Task Votaciones_ViajeIndividual_LanzaSoloViajeGrupal()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, org, _) = await ViajeConDosAsync(db, TipoViaje.Individual);

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => Votaciones(db).CrearAsync(viajeId, org, Pregunta("A", "B")));

        Assert.Equal(CodigosError.SoloViajeGrupal, ex.Codigo);
    }
}
