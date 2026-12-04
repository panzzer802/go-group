using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Data;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>Reglas de negocio del itinerario y las notas (RF-07 y RF-08).</summary>
public class ItinerarioServiceTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    private static ItinerarioService Crear(GoGroupDbContext db) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new ItinerarioRepository(db), TimeProvider.System);

    private static ActividadRequest Actividad(DateOnly fecha, string titulo = "Playa Olas Altas") =>
        new(titulo, null, fecha, new TimeOnly(10, 0), "Malecón", 150m);

    /// <summary>Viaje grupal de 3 días con un organizador y un participante.</summary>
    private static async Task<(int ViajeId, int OrgId, int ParticipanteId)> ViajeConDosAsync(GoGroupDbContext db)
    {
        var viajes = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var part = await Fabrica.CrearUsuarioAsync(db, "Jesus");
        var viaje = await viajes.CrearAsync(org.Id,
            new CrearViajeRequest("Mazatlán", "Mazatlán, Sinaloa", TipoViaje.Grupal, Inicio, Inicio.AddDays(2), null));
        await viajes.UnirseAsync(part.Id, viaje.CodigoInvitacion!);
        return (viaje.Id, org.Id, part.Id);
    }

    [Fact]
    public async Task CrearActividad_FechaFueraDelViaje_LanzaValidacion400()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, _) = await ViajeConDosAsync(db);

        var ex = await Assert.ThrowsAsync<ValidacionException>(() =>
            Crear(db).CrearActividadAsync(viajeId, orgId, Actividad(Inicio.AddDays(5))));

        Assert.Equal(CodigosError.FechaFueraDelViaje, ex.Codigo);
        Assert.Empty(db.Actividades);
    }

    private static EditarViajeRequest Fechas(int desde, int hasta) =>
        new("Mazatlán", "Mazatlán, Sinaloa", Inicio.AddDays(desde), Inicio.AddDays(hasta), null);

    [Fact]
    public async Task AcortarViaje_ConActividadesFuera_LanzaConflicto409_YNoCambiaNada()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, _) = await ViajeConDosAsync(db);
        await Crear(db).CrearActividadAsync(viajeId, orgId, Actividad(Inicio.AddDays(2)));

        var ex = await Assert.ThrowsAsync<ConflictoException>(() =>
            Fabrica.CrearViajeService(db).EditarAsync(viajeId, orgId, Fechas(0, 1)));

        Assert.Equal(CodigosError.ItinerarioFueraDeFechas, ex.Codigo);
        Assert.Equal(Inicio.AddDays(2), db.Viajes.Single().FechaFin);
    }

    [Fact]
    public async Task MoverViajeCompleto_MueveSusActividadesYNotas()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, _) = await ViajeConDosAsync(db);
        await Crear(db).CrearActividadAsync(viajeId, orgId, Actividad(Inicio.AddDays(2)));
        await Crear(db).CrearNotaAsync(viajeId, orgId, new NotaRequest("Check-in", null, Inicio));

        await Fabrica.CrearViajeService(db).EditarAsync(viajeId, orgId, Fechas(7, 9));

        Assert.Equal(Inicio.AddDays(9), db.Actividades.Single().Fecha);
        Assert.Equal(Inicio.AddDays(7), db.Notas.Single().Fecha);
    }

    [Theory]
    [InlineData(60)]     // 61 días
    [InlineData(900000)] // año 4490
    public async Task CrearOEditarViaje_DemasiadoLargo_LanzaFechasInvalidas400(int ultimoDia)
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, _) = await ViajeConDosAsync(db);

        var ex = await Assert.ThrowsAsync<ValidacionException>(() =>
            Fabrica.CrearViajeService(db).EditarAsync(viajeId, orgId, Fechas(0, ultimoDia)));

        Assert.Equal(CodigosError.FechasInvalidas, ex.Codigo);
    }

    [Fact]
    public async Task ListarActividades_NoIntegrante_LanzaProhibido403()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, _, _) = await ViajeConDosAsync(db);
        var extrano = await Fabrica.CrearUsuarioAsync(db, "Extrano");

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() =>
            Crear(db).ListarActividadesAsync(viajeId, extrano.Id, null));

        Assert.Equal(CodigosError.NoEsMiembro, ex.Codigo);
    }

    [Fact]
    public async Task EditarActividad_ParticipanteQueNoLaCreo_LanzaProhibido_YOrganizadorSiPuede()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, partId) = await ViajeConDosAsync(db);
        var servicio = Crear(db);
        var creada = await servicio.CrearActividadAsync(viajeId, orgId, Actividad(Inicio));

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() =>
            servicio.EditarActividadAsync(creada.Id, partId, Actividad(Inicio, "Cambio no permitido")));
        Assert.Equal(CodigosError.SoloCreadorUOrganizador, ex.Codigo);

        // El participante crea la suya y el organizador puede editarla.
        var dePart = await servicio.CrearActividadAsync(viajeId, partId, Actividad(Inicio.AddDays(1), "Acuario"));
        var editada = await servicio.EditarActividadAsync(dePart.Id, orgId, Actividad(Inicio.AddDays(1), "Acuario Mazatlán"));
        Assert.Equal("Acuario Mazatlán", editada.Titulo);
    }

    [Fact]
    public async Task EliminarActividad_ConNotas_BorraTambienLasNotas()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, partId) = await ViajeConDosAsync(db);
        var servicio = Crear(db);
        var actividad = await servicio.CrearActividadAsync(viajeId, orgId, Actividad(Inicio));
        await servicio.CrearNotaAsync(viajeId, partId, new NotaRequest("Llevar bloqueador", actividad.Id, null));

        var notas = await servicio.ListarNotasAsync(viajeId, orgId, actividad.Id, null);
        Assert.Single(notas);
        Assert.Equal("Jesus", notas[0].UsuarioNombre);

        await servicio.EliminarActividadAsync(actividad.Id, orgId);

        Assert.Empty(db.Actividades);
        Assert.Empty(db.Notas);
    }
}
