using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Data;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>Reglas de la lista de equipaje compartida (RF-22).</summary>
public class EquipajeServiceTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    private static EquipajeService Crear(GoGroupDbContext db) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new EquipajeRepository(db), TimeProvider.System);

    private static async Task<(int ViajeId, int OrgId, int AnaId, int LuisId)> ViajeGrupalAsync(GoGroupDbContext db)
    {
        var viajes = Fabrica.CrearViajeService(db);
        var org = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var ana = await Fabrica.CrearUsuarioAsync(db, "Ana");
        var luis = await Fabrica.CrearUsuarioAsync(db, "Luis");
        var viaje = await viajes.CrearAsync(org.Id,
            new CrearViajeRequest("Mazatlán", "Mazatlán, Sinaloa", TipoViaje.Grupal, Inicio, Inicio.AddDays(2), null));
        await viajes.UnirseAsync(ana.Id, viaje.CodigoInvitacion!);
        await viajes.UnirseAsync(luis.Id, viaje.CodigoInvitacion!);
        return (viaje.Id, org.Id, ana.Id, luis.Id);
    }

    [Fact]
    public async Task CualquierIntegrante_AgregaAsignaYMarcaEmpacado()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, anaId, luisId) = await ViajeGrupalAsync(db);
        var servicio = Crear(db);

        var bocina = await servicio.CrearAsync(viajeId, orgId, new("  Bocina  ", anaId));
        Assert.Equal("Bocina", bocina.Nombre);
        Assert.Equal("Ana", bocina.AsignadoANombre);
        Assert.False(bocina.Empacado);

        // Luis no la agregó ni la lleva, pero puede marcarla y reasignarla.
        var editada = await servicio.EditarAsync(bocina.Id, luisId, new("Bocina", luisId, true));
        Assert.True(editada.Empacado);
        Assert.Equal(luisId, editada.AsignadoAId);
        Assert.Single(await servicio.ListarAsync(viajeId, anaId));
    }

    [Fact]
    public async Task AsignarAQuienNoEsIntegrante_Lanza400()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, _, _) = await ViajeGrupalAsync(db);
        var extrano = await Fabrica.CrearUsuarioAsync(db, "Extrano");

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => Crear(db).CrearAsync(viajeId, orgId, new("Hielera", extrano.Id)));
        Assert.Equal(CodigosError.AsignadoNoEsMiembro, ex.Codigo);
    }

    [Fact]
    public async Task ViajeIndividual_FuncionaSinAsignar_YNoPermiteAsignar()
    {
        await using var db = Fabrica.CrearDb();
        var yo = await Fabrica.CrearUsuarioAsync(db, "Sola");
        var viaje = await Fabrica.CrearViajeService(db).CrearAsync(yo.Id,
            new CrearViajeRequest("Oaxaca", "Oaxaca", TipoViaje.Individual, Inicio, Inicio.AddDays(3), null));
        var servicio = Crear(db);

        var cargador = await servicio.CrearAsync(viaje.Id, yo.Id, new("Cargador", null));
        await servicio.EditarAsync(cargador.Id, yo.Id, new("Cargador", null, true));
        var ex = await Assert.ThrowsAsync<ValidacionException>(() => servicio.CrearAsync(viaje.Id, yo.Id, new("Pasaporte", yo.Id)));

        Assert.Equal(CodigosError.SoloViajeGrupal, ex.Codigo);
        Assert.True((await servicio.ListarAsync(viaje.Id, yo.Id)).Single().Empacado);
    }

    [Fact]
    public async Task Eliminar_SoloQuienLoAgregoOElOrganizador()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, anaId, luisId) = await ViajeGrupalAsync(db);
        var servicio = Crear(db);
        var deAna = await servicio.CrearAsync(viajeId, anaId, new("Toallas", null));
        var otroDeAna = await servicio.CrearAsync(viajeId, anaId, new("Bloqueador", null));

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() => servicio.EliminarAsync(deAna.Id, luisId));
        Assert.Equal(CodigosError.SoloCreadorUOrganizador, ex.Codigo);

        await servicio.EliminarAsync(deAna.Id, anaId);
        await servicio.EliminarAsync(otroDeAna.Id, orgId);
        Assert.Empty(db.ArticulosEquipaje);
    }

    [Fact]
    public async Task QuienNoEsIntegrante_NoVeNiModifica403()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, _, _) = await ViajeGrupalAsync(db);
        var extrano = await Fabrica.CrearUsuarioAsync(db, "Extrano");
        var servicio = Crear(db);
        var articulo = await servicio.CrearAsync(viajeId, orgId, new("Hielera", null));

        await Assert.ThrowsAsync<ProhibidoException>(() => servicio.ListarAsync(viajeId, extrano.Id));
        await Assert.ThrowsAsync<ProhibidoException>(() => servicio.EditarAsync(articulo.Id, extrano.Id, new("Mía", null, true)));
        await Assert.ThrowsAsync<ProhibidoException>(() => servicio.EliminarAsync(articulo.Id, extrano.Id));
    }

    [Fact]
    public async Task AlSalirDelViaje_SusArticulosQuedanSinAsignar()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, anaId, luisId) = await ViajeGrupalAsync(db);
        var servicio = Crear(db);
        await servicio.CrearAsync(viajeId, orgId, new("Bocina", anaId));
        await servicio.CrearAsync(viajeId, orgId, new("Hielera", luisId));

        await Fabrica.CrearViajeService(db).QuitarMiembroAsync(viajeId, anaId, anaId);

        var lista = await servicio.ListarAsync(viajeId, orgId);
        Assert.Null(lista.Single(a => a.Nombre == "Bocina").AsignadoAId);
        Assert.Equal(luisId, lista.Single(a => a.Nombre == "Hielera").AsignadoAId);
    }

    [Fact]
    public async Task ListaLlena_Lanza409()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, orgId, _, _) = await ViajeGrupalAsync(db);
        var servicio = Crear(db);
        for (var i = 0; i < EquipajeService.MaxArticulos; i++) await servicio.CrearAsync(viajeId, orgId, new($"Artículo {i}", null));

        var ex = await Assert.ThrowsAsync<ConflictoException>(() => servicio.CrearAsync(viajeId, orgId, new("Uno más", null)));
        Assert.Equal(CodigosError.EquipajeLleno, ex.Codigo);
    }
}
