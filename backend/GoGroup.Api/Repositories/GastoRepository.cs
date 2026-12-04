using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Repositories;

public sealed class GastoRepository(GoGroupDbContext db) : IGastoRepository
{
    public async Task<IReadOnlyList<Gasto>> ListarAsync(int viajeId, CancellationToken ct = default) =>
        await db.Gastos
            .Include(g => g.PagadoPor)
            .Include(g => g.Participantes).ThenInclude(p => p.Usuario)
            .Where(g => g.ViajeId == viajeId)
            .OrderByDescending(g => g.Fecha).ThenByDescending(g => g.Id)
            .AsNoTracking()
            .ToListAsync(ct);

    public Task<Gasto?> ObtenerAsync(int id, CancellationToken ct = default) =>
        db.Gastos
            .Include(g => g.PagadoPor)
            .Include(g => g.Participantes).ThenInclude(p => p.Usuario)
            .FirstOrDefaultAsync(g => g.Id == id, ct);

    public async Task AgregarAsync(Gasto gasto, CancellationToken ct = default)
    {
        db.Gastos.Add(gasto); // EF inserta también los GastoParticipantes de la colección
        await db.SaveChangesAsync(ct);
    }

    public async Task EliminarAsync(Gasto gasto, CancellationToken ct = default)
    {
        db.Gastos.Remove(gasto); // la BD borra sus participantes en cascada
        await db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<Liquidacion>> ListarLiquidacionesAsync(int viajeId, CancellationToken ct = default) =>
        await db.Liquidaciones
            .Include(l => l.DeUsuario)
            .Include(l => l.AUsuario)
            .Where(l => l.ViajeId == viajeId)
            .OrderByDescending(l => l.Fecha).ThenByDescending(l => l.Id)
            .AsNoTracking()
            .ToListAsync(ct);

    public async Task AgregarLiquidacionAsync(Liquidacion liquidacion, CancellationToken ct = default)
    {
        db.Liquidaciones.Add(liquidacion);
        await db.SaveChangesAsync(ct);
    }

    public async Task<T> EnExclusivaAsync<T>(int viajeId, Func<Task<T>> accion, CancellationToken ct = default)
    {
        if (!db.Database.IsRelational()) return await accion(); // EF InMemory (pruebas unitarias)

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        // Bloqueo con nombre de SQL Server: se libera solo al terminar la transacción.
        var recurso = $"pagos-viaje-{viajeId}";
        try
        {
            await db.Database.ExecuteSqlAsync($"""
            DECLARE @r int;
            EXEC @r = sp_getapplock @Resource = {recurso}, @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 20000;
            IF @r < 0 THROW 50001, 'No se pudo obtener el bloqueo de pagos del viaje.', 1;
            """, ct);
        }
        catch (SqlException ex) when (ex.Number == 50001) // servidor muy lento: no llegó su turno
        {
            throw new ConflictoException(CodigosError.PagoEnProceso, "Se está registrando otro pago de este viaje. Espera un momento y revisa las cuentas.");
        }
        var resultado = await accion();
        await tx.CommitAsync(ct);
        return resultado;
    }

    public Task GuardarCambiosAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}
