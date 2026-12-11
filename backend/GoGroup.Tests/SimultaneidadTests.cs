using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Data;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>Peticiones simultáneas contra SQL Server real: pagos duplicados (E-01) y registros con el mismo correo (E-07).</summary>
[Collection(SqlServerPruebas.Coleccion)]
[Trait("Categoria", "Integracion")] // solo las unitarias: dotnet test --filter "Categoria!=Integracion"
public class SimultaneidadTests
{
    private static BalanceService Balance(GoGroupDbContext db) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new GastoRepository(db), TimeProvider.System);

    [FactSqlServer]
    public async Task TresPagosIgualesALaVez_SoloSeRegistraUno()
    {
        await using var sql = await SqlServerPruebas.CrearAsync();
        int viajeId, jose, jesus;
        await using (var db = sql.Contexto())
        {
            jose = (await Fabrica.CrearUsuarioAsync(db, "Jose")).Id;
            jesus = (await Fabrica.CrearUsuarioAsync(db, "Jesus")).Id;
            var viajes = Fabrica.CrearViajeService(db);
            var inicio = new DateOnly(2026, 12, 12);
            var viaje = await viajes.CrearAsync(jose, new CrearViajeRequest("Mazatlán", "Mazatlán, Sinaloa", TipoViaje.Grupal, inicio, inicio.AddDays(2), null));
            viajeId = viaje.Id;
            await viajes.UnirseAsync(jesus, viaje.CodigoInvitacion!);
            var gastos = new GastoService(new ViajeRepository(db), new MiembroViajeRepository(db), new GastoRepository(db), TimeProvider.System);
            await gastos.CrearAsync(viajeId, jose, new GastoRequest("Cena", 600m, CategoriaGasto.Comida, jose, [jose, jesus], null));
        }

        // Cada pago usa su propio DbContext, igual que tres peticiones HTTP distintas.
        async Task<string> PagarAsync()
        {
            await using var db = sql.Contexto();
            try
            {
                await Balance(db).RegistrarPagoAsync(viajeId, jesus, new LiquidacionRequest(jesus, jose, 300m));
                return "registrado";
            }
            catch (AppException ex) // deuda ya saldada o, en una máquina muy lenta, PAGO_EN_PROCESO
            {
                return ex.Codigo;
            }
        }
        var resultados = await Task.WhenAll(Enumerable.Range(0, 3).Select(_ => Task.Run(PagarAsync)));

        await using var final = sql.Contexto();
        var balance = await Balance(final).ObtenerAsync(viajeId, jose);
        Assert.Equal(1, resultados.Count(r => r == "registrado"));
        Assert.All(resultados.Where(r => r != "registrado"), r => Assert.Contains(r, new[] { CodigosError.MontoExcedeDeuda, CodigosError.PagoEnProceso }));
        Assert.Single(balance.Pagos);
        Assert.All(balance.Saldos, s => Assert.Equal(0m, s.Saldo));
    }

    [FactSqlServer] // E-07
    public async Task TresRegistrosALaVezConElMismoCorreo_UnoEntraYLosDemasRecibenCorreoDuplicado()
    {
        await using var sql = await SqlServerPruebas.CrearAsync();
        async Task<string> RegistrarAsync()
        {
            await using var db = sql.Contexto();
            try
            {
                await Fabrica.CrearAuthService(db).RegistrarAsync(new RegistroRequest("Jose", "jose@prueba.mx", "Viajes2026"));
                return "ok";
            }
            catch (ConflictoException ex)
            {
                return ex.Codigo;
            }
        }
        var r = await Task.WhenAll(Enumerable.Range(0, 3).Select(_ => Task.Run(RegistrarAsync)));

        Assert.Equal(1, r.Count(x => x == "ok"));
        Assert.Equal(2, r.Count(x => x == CodigosError.CorreoDuplicado));
    }
}
