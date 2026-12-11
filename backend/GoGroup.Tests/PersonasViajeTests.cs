using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Enums;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>Número de personas del viaje (ronda de la feria): se captura al crear y se edita después.</summary>
public class PersonasViajeTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    [Fact]
    public async Task Grupal_GuardaLasPersonas_YSeEditan_SinValorSeConservan()
    {
        var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var jose = await Fabrica.CrearUsuarioAsync(db, "Jose");

        var v = await servicio.CrearAsync(jose.Id, new CrearViajeRequest("Mazatlán", "Mazatlán", TipoViaje.Grupal, Inicio, Inicio.AddDays(2), 3000m, 5));
        Assert.Equal(5, v.NumeroPersonas);

        v = await servicio.EditarAsync(v.Id, jose.Id, new EditarViajeRequest("Mazatlán", "Mazatlán", Inicio, Inicio.AddDays(2), 3000m, 6));
        Assert.Equal(6, v.NumeroPersonas);

        v = await servicio.EditarAsync(v.Id, jose.Id, new EditarViajeRequest("Mazatlán", "Mazatlán", Inicio, Inicio.AddDays(2), 3000m));
        Assert.Equal(6, v.NumeroPersonas);
    }

    [Fact]
    public async Task Individual_SiempreEsUnaPersona()
    {
        var db = Fabrica.CrearDb();
        var jose = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var v = await Fabrica.CrearViajeService(db).CrearAsync(jose.Id, new CrearViajeRequest("Solo", "Oaxaca", TipoViaje.Individual, Inicio, Inicio, null, 4));
        Assert.Equal(1, v.NumeroPersonas);
    }
}

/// <summary>RF-06: pasar el rol de organizador y, ya como participante, salir del viaje.</summary>
public class TransferirOrganizadorTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    [Fact]
    public async Task Organizador_PasaElRol_YDespuesPuedeSalir()
    {
        var db = Fabrica.CrearDb();
        var servicio = Fabrica.CrearViajeService(db);
        var jose = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var ana = await Fabrica.CrearUsuarioAsync(db, "Ana");
        var v = await servicio.CrearAsync(jose.Id, new CrearViajeRequest("Mazatlán", "Mazatlán", TipoViaje.Grupal, Inicio, Inicio, null, 2));
        await servicio.UnirseAsync(ana.Id, v.CodigoInvitacion!);

        await Assert.ThrowsAsync<GoGroup.Api.Common.Exceptions.ValidacionException>(() => servicio.QuitarMiembroAsync(v.Id, jose.Id, jose.Id));
        await Assert.ThrowsAsync<GoGroup.Api.Common.Exceptions.ProhibidoException>(() => servicio.TransferirOrganizadorAsync(v.Id, jose.Id, ana.Id));

        var r = await servicio.TransferirOrganizadorAsync(v.Id, ana.Id, jose.Id);
        Assert.Equal(RolEnViaje.Participante, r.MiRol);
        Assert.Equal(RolEnViaje.Organizador, r.Miembros.Single(m => m.UsuarioId == ana.Id).RolEnViaje);

        await servicio.QuitarMiembroAsync(v.Id, jose.Id, jose.Id);
        var restante = Assert.Single(await servicio.ListarMiembrosAsync(v.Id, ana.Id));
        Assert.Equal(ana.Id, restante.UsuarioId);
    }
}
