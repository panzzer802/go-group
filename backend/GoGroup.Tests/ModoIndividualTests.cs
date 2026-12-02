using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Data;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>RF-17: un viaje individual no tiene funciones de grupo, pero sí itinerario y gastos personales.</summary>
public class ModoIndividualTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    private static async Task<(int ViajeId, int YoId)> ViajeIndividualAsync(GoGroupDbContext db)
    {
        var yo = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var viaje = await Fabrica.CrearViajeService(db).CrearAsync(yo.Id,
            new CrearViajeRequest("Mochilazo", "Oaxaca, Oaxaca", TipoViaje.Individual, Inicio, Inicio.AddDays(3), 5000m));
        return (viaje.Id, yo.Id);
    }

    private static GastoService Gastos(GoGroupDbContext db) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new GastoRepository(db), TimeProvider.System);

    private static BalanceService Balance(GoGroupDbContext db) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new GastoRepository(db), TimeProvider.System);

    [Fact]
    public async Task ListarIntegrantes_ViajeIndividual_LanzaSoloViajeGrupal()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, yo) = await ViajeIndividualAsync(db);

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => Fabrica.CrearViajeService(db).ListarMiembrosAsync(viajeId, yo));

        Assert.Equal(CodigosError.SoloViajeGrupal, ex.Codigo);
    }

    [Fact]
    public async Task RegistrarPago_ViajeIndividual_LanzaSoloViajeGrupal()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, yo) = await ViajeIndividualAsync(db);

        var ex = await Assert.ThrowsAsync<ValidacionException>(() =>
            Balance(db).RegistrarPagoAsync(viajeId, yo, new LiquidacionRequest(yo, yo + 1, 100m)));

        Assert.Equal(CodigosError.SoloViajeGrupal, ex.Codigo);
    }

    [Fact]
    public async Task GastosPersonales_ViajeIndividual_SeRegistranSinTransferencias()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, yo) = await ViajeIndividualAsync(db);

        await Gastos(db).CrearAsync(viajeId, yo, new GastoRequest("Hostal", 450m, CategoriaGasto.Hospedaje, yo, [yo], null));
        var balance = await Balance(db).ObtenerAsync(viajeId, yo);

        Assert.Equal(450m, balance.TotalGastado);
        Assert.Empty(balance.Transferencias);
        Assert.Equal(0m, Assert.Single(balance.Saldos).Saldo);
    }
}
