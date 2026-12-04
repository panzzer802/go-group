using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Data;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>Reglas de los gastos (RF-09, CU-02) y del balance con pagos (RF-10, CU-03).</summary>
public class GastoServiceTests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    private static GastoService Gastos(GoGroupDbContext db) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new GastoRepository(db), TimeProvider.System);

    private static BalanceService Balance(GoGroupDbContext db) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new GastoRepository(db), TimeProvider.System);

    private static GastoRequest Gasto(decimal monto, int pagadoPor, params int[] participantes) =>
        new("Cena en el malecón", monto, CategoriaGasto.Comida, pagadoPor, participantes, null);

    /// <summary>Viaje grupal con organizador (Jose) y dos participantes (Jesus y Ana).</summary>
    private static async Task<(int ViajeId, int Jose, int Jesus, int Ana)> ViajeDeTresAsync(GoGroupDbContext db)
    {
        var viajes = Fabrica.CrearViajeService(db);
        var jose = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var jesus = await Fabrica.CrearUsuarioAsync(db, "Jesus");
        var ana = await Fabrica.CrearUsuarioAsync(db, "Ana");
        var viaje = await viajes.CrearAsync(jose.Id,
            new CrearViajeRequest("Mazatlán", "Mazatlán, Sinaloa", TipoViaje.Grupal, Inicio, Inicio.AddDays(2), null));
        await viajes.UnirseAsync(jesus.Id, viaje.CodigoInvitacion!);
        await viajes.UnirseAsync(ana.Id, viaje.CodigoInvitacion!);
        return (viaje.Id, jose.Id, jesus.Id, ana.Id);
    }

    [Fact]
    public async Task CrearGasto_DivideAlCentavoEntreLosParticipantes()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, jose, jesus, ana) = await ViajeDeTresAsync(db);

        var gasto = await Gastos(db).CrearAsync(viajeId, jose, Gasto(100m, jose, jose, jesus, ana));

        Assert.Equal(3, gasto.Participantes.Count);
        Assert.Equal(100m, gasto.Participantes.Sum(p => p.MontoAsignado));
        Assert.Equal([33.34m, 33.33m, 33.33m], gasto.Participantes.Select(p => p.MontoAsignado));
    }

    [Fact]
    public async Task CrearGasto_SinParticipantes_LanzaValidacion400()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, jose, _, _) = await ViajeDeTresAsync(db);

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => Gastos(db).CrearAsync(viajeId, jose, Gasto(100m, jose)));

        Assert.Equal(CodigosError.SinParticipantes, ex.Codigo);
        Assert.Empty(db.Gastos);
    }

    [Fact]
    public async Task CrearGasto_ParticipanteQueNoEsIntegrante_LanzaValidacion400()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, jose, jesus, _) = await ViajeDeTresAsync(db);
        var extrano = await Fabrica.CrearUsuarioAsync(db, "Extrano");

        var ex = await Assert.ThrowsAsync<ValidacionException>(() =>
            Gastos(db).CrearAsync(viajeId, jose, Gasto(300m, jose, jose, jesus, extrano.Id)));

        Assert.Equal(CodigosError.ParticipanteNoEsMiembro, ex.Codigo);
    }

    [Fact]
    public async Task ListarGastos_NoIntegrante_LanzaProhibido403()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, _, _, _) = await ViajeDeTresAsync(db);
        var extrano = await Fabrica.CrearUsuarioAsync(db, "Extrano");

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() => Gastos(db).ListarAsync(viajeId, extrano.Id));

        Assert.Equal(CodigosError.NoEsMiembro, ex.Codigo);
    }

    [Fact]
    public async Task EditarGasto_QuienNoPago_LanzaProhibido_YOrganizadorPuedeCambiarParticipantes()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, jose, jesus, ana) = await ViajeDeTresAsync(db);
        var servicio = Gastos(db);
        var gasto = await servicio.CrearAsync(viajeId, ana, Gasto(90m, ana, jose, jesus, ana));

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() =>
            servicio.EditarAsync(gasto.Id, jesus, Gasto(90m, ana, jesus)));
        Assert.Equal(CodigosError.SoloPagadorUOrganizador, ex.Codigo);

        // El organizador quita a Jesús y el monto se reparte entre los dos que quedan.
        var editado = await servicio.EditarAsync(gasto.Id, jose, Gasto(90m, ana, jose, ana));
        Assert.Equal([jose, ana], editado.Participantes.Select(p => p.UsuarioId));
        Assert.All(editado.Participantes, p => Assert.Equal(45m, p.MontoAsignado));
    }

    [Fact]
    public async Task Balance_GastoOpcional_SoloAfectaAQuienesParticiparon()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, jose, jesus, ana) = await ViajeDeTresAsync(db);
        // José paga $700 de una cena solo para él y Jesús; Ana no fue.
        await Gastos(db).CrearAsync(viajeId, jose, Gasto(700m, jose, jose, jesus));

        var balance = await Balance(db).ObtenerAsync(viajeId, ana);

        Assert.Equal(700m, balance.TotalGastado);
        Assert.Equal(0m, balance.Saldos.Single(s => s.UsuarioId == ana).Saldo);
        var t = Assert.Single(balance.Transferencias);
        Assert.Equal((jesus, jose, 350m), (t.DeUsuarioId, t.AUsuarioId, t.Monto));
    }

    [Fact]
    public async Task RegistrarPago_SaldaLaDeuda_YNoPermitePagarDeMas()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, jose, jesus, _) = await ViajeDeTresAsync(db);
        await Gastos(db).CrearAsync(viajeId, jose, Gasto(700m, jose, jose, jesus));
        var balance = Balance(db);

        var ex = await Assert.ThrowsAsync<ValidacionException>(() =>
            balance.RegistrarPagoAsync(viajeId, jesus, new LiquidacionRequest(jesus, jose, 400m)));
        Assert.Equal(CodigosError.MontoExcedeDeuda, ex.Codigo);

        await balance.RegistrarPagoAsync(viajeId, jesus, new LiquidacionRequest(jesus, jose, 350m));
        var final = await balance.ObtenerAsync(viajeId, jose);

        Assert.Empty(final.Transferencias);
        Assert.All(final.Saldos, s => Assert.Equal(0m, s.Saldo));
        Assert.Single(final.Pagos);
    }

    [Fact]
    public async Task IntegranteQueSalioConDeuda_SePuedeSaldar_YCorregirElGasto()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, jose, jesus, _) = await ViajeDeTresAsync(db);
        var gasto = await Gastos(db).CrearAsync(viajeId, jose, Gasto(700m, jose, jose, jesus));
        await Fabrica.CrearViajeService(db).QuitarMiembroAsync(viajeId, jesus, jesus); // Jesús se sale debiendo $350

        var editado = await Gastos(db).EditarAsync(gasto.Id, jose, Gasto(600m, jose, jose, jesus) with { Concepto = "Cena corregida" });
        Assert.Equal(2, editado.Participantes.Count);

        await Balance(db).RegistrarPagoAsync(viajeId, jose, new LiquidacionRequest(jesus, jose, 300m));
        var final = await Balance(db).ObtenerAsync(viajeId, jose);
        Assert.Empty(final.Transferencias);
        Assert.DoesNotContain(final.Saldos, s => s.UsuarioId == jesus); // sin saldo ya no aparece
    }

    [Fact]
    public async Task RegistrarPago_TerceroQueNoEsOrganizador_LanzaProhibido403()
    {
        await using var db = Fabrica.CrearDb();
        var (viajeId, jose, jesus, ana) = await ViajeDeTresAsync(db);
        await Gastos(db).CrearAsync(viajeId, jose, Gasto(700m, jose, jose, jesus));

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() =>
            Balance(db).RegistrarPagoAsync(viajeId, ana, new LiquidacionRequest(jesus, jose, 350m)));

        Assert.Equal(CodigosError.SinPermiso, ex.Codigo);
    }
}
