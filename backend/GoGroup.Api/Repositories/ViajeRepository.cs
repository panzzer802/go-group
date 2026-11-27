using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Repositories;

public sealed class ViajeRepository(GoGroupDbContext db) : IViajeRepository
{
    public Task<Viaje?> ObtenerPorIdAsync(int id, CancellationToken ct = default) =>
        db.Viajes.FirstOrDefaultAsync(v => v.Id == id, ct);

    public Task<Viaje?> ObtenerConMiembrosAsync(int id, CancellationToken ct = default) =>
        db.Viajes
            .Include(v => v.Miembros.OrderBy(m => m.FechaUnion))
            .ThenInclude(m => m.Usuario)
            .FirstOrDefaultAsync(v => v.Id == id, ct);

    public Task<Viaje?> ObtenerPorCodigoAsync(string codigo, CancellationToken ct = default) =>
        db.Viajes.FirstOrDefaultAsync(v => v.CodigoInvitacion == codigo, ct);

    public Task<bool> ExisteCodigoAsync(string codigo, CancellationToken ct = default) =>
        db.Viajes.AnyAsync(v => v.CodigoInvitacion == codigo, ct);

    public async Task<IReadOnlyList<ViajeConResumen>> ListarPorUsuarioAsync(int usuarioId, CancellationToken ct = default)
    {
        // Una sola consulta: el viaje, cuántos miembros tiene, mi rol y lo aportado (confirmado) a la vaca.
        var filas = await db.MiembrosViaje
            .Where(m => m.UsuarioId == usuarioId)
            .OrderBy(m => m.Viaje.FechaInicio)
            .Select(m => new
            {
                m.Viaje,
                Total = m.Viaje.Miembros.Count,
                m.RolEnViaje,
                Aportado = m.Viaje.Aportaciones
                    .Where(a => a.Estado == EstadoAportacion.Confirmada)
                    .Sum(a => (decimal?)a.Monto) ?? 0m,
            })
            .AsNoTracking()
            .ToListAsync(ct);

        return filas.Select(f => new ViajeConResumen(f.Viaje, f.Total, f.RolEnViaje, f.Aportado)).ToList();
    }

    public async Task<decimal> SumarAportacionesConfirmadasAsync(int viajeId, CancellationToken ct = default) =>
        await db.Aportaciones
            .Where(a => a.ViajeId == viajeId && a.Estado == EstadoAportacion.Confirmada)
            .SumAsync(a => (decimal?)a.Monto, ct) ?? 0m;

    public async Task AgregarAsync(Viaje viaje, CancellationToken ct = default)
    {
        db.Viajes.Add(viaje); // EF inserta también los MiembrosViaje de la colección
        await db.SaveChangesAsync(ct);
    }

    public async Task EliminarAsync(Viaje viaje, CancellationToken ct = default)
    {
        db.Viajes.Remove(viaje);
        await db.SaveChangesAsync(ct);
    }

    public Task GuardarCambiosAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}
