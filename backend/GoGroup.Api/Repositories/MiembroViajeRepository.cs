using System.Data;
using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Repositories;

public sealed class MiembroViajeRepository(GoGroupDbContext db) : IMiembroViajeRepository
{
    public Task<MiembroViaje?> ObtenerAsync(int viajeId, int usuarioId, CancellationToken ct = default) =>
        db.MiembrosViaje.FirstOrDefaultAsync(m => m.ViajeId == viajeId && m.UsuarioId == usuarioId, ct);

    public async Task<IReadOnlyList<MiembroViaje>> ListarAsync(int viajeId, CancellationToken ct = default) =>
        await db.MiembrosViaje
            .Include(m => m.Usuario)
            .Where(m => m.ViajeId == viajeId)
            .OrderBy(m => m.FechaUnion)
            .AsNoTracking()
            .ToListAsync(ct);

    public Task<int> ContarAsync(int viajeId, CancellationToken ct = default) =>
        db.MiembrosViaje.CountAsync(m => m.ViajeId == viajeId, ct);

    public async Task<ResultadoUnion> AgregarSiHayCupoAsync(MiembroViaje miembro, int maximo, CancellationToken ct = default)
    {
        // Con SERIALIZABLE, si dos personas se unen al mismo tiempo SQL Server puede elegir a una
        // como "víctima" de un interbloqueo (error 1205). En ese caso se reintenta.
        for (var intento = 1; ; intento++)
        {
            try
            {
                return await IntentarAgregarAsync(miembro, maximo, ct);
            }
            catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 1205 } && intento < 3)
            {
                db.Entry(miembro).State = EntityState.Detached;
            }
            catch (SqlException ex) when (ex.Number == 1205 && intento < 3)
            {
                db.Entry(miembro).State = EntityState.Detached;
            }
        }
    }

    private async Task<ResultadoUnion> IntentarAgregarAsync(MiembroViaje miembro, int maximo, CancellationToken ct)
    {
        // El proveedor InMemory (pruebas) no maneja transacciones; SQL Server sí.
        await using var tx = db.Database.IsRelational()
            ? await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct)
            : null;
        try
        {
            if (await db.MiembrosViaje.AnyAsync(m => m.ViajeId == miembro.ViajeId && m.UsuarioId == miembro.UsuarioId, ct))
                return ResultadoUnion.Duplicado;
            if (await ContarAsync(miembro.ViajeId, ct) >= maximo)
                return ResultadoUnion.Lleno;

            db.MiembrosViaje.Add(miembro);
            await db.SaveChangesAsync(ct);
            if (tx is not null) await tx.CommitAsync(ct);
            return ResultadoUnion.Agregado;
        }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        {
            // Violación del UNIQUE (ViajeId, UsuarioId): la misma persona se unió dos veces casi al mismo tiempo.
            db.Entry(miembro).State = EntityState.Detached;
            return ResultadoUnion.Duplicado;
        }
    }

    public async Task EliminarAsync(MiembroViaje miembro, CancellationToken ct = default)
    {
        // Lo que llevaba en la lista de equipaje queda sin asignar (RF-22); se guarda junto con la salida.
        var asignados = await db.ArticulosEquipaje
            .Where(a => a.ViajeId == miembro.ViajeId && a.AsignadoAId == miembro.UsuarioId)
            .ToListAsync(ct);
        foreach (var a in asignados) a.AsignadoAId = null;
        db.MiembrosViaje.Remove(miembro);
        await db.SaveChangesAsync(ct);
    }
}
