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
