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
            .Include(v => v.Aportaciones.Where(a => a.Estado == EstadoAportacion.Confirmada))
            .FirstOrDefaultAsync(v => v.Id == id, ct);

    public async Task<Viaje?> ObtenerConItinerarioAsync(int id, CancellationToken ct = default)
    {
        var viaje = await db.Viajes.Include(v => v.Actividades).FirstOrDefaultAsync(v => v.Id == id, ct);
        if (viaje is not null) await db.Entry(viaje).Collection(v => v.Notas).LoadAsync(ct);
        return viaje;
    }

    public Task<Viaje?> ObtenerPorCodigoAsync(string codigo, CancellationToken ct = default) =>
        db.Viajes.FirstOrDefaultAsync(v => v.CodigoInvitacion == codigo, ct);

    public Task<bool> ExisteCodigoAsync(string codigo, CancellationToken ct = default) =>
        db.Viajes.AnyAsync(v => v.CodigoInvitacion == codigo, ct);

    public async Task<IReadOnlyList<ViajeConResumen>> ListarPorUsuarioAsync(int usuarioId, CancellationToken ct = default)
    {
        // Una sola consulta: el viaje, cuántos miembros tiene, mi rol y cuántos ya aportaron a la vaca.
        var filas = await db.MiembrosViaje
            .Where(m => m.UsuarioId == usuarioId)
            .OrderBy(m => m.Viaje.FechaInicio)
            .Select(m => new
            {
                m.Viaje,
                Total = m.Viaje.Miembros.Count,
                m.RolEnViaje,
                Aportaron = m.Viaje.Miembros.Count(x => m.Viaje.Aportaciones.Any(a => a.UsuarioId == x.UsuarioId && a.Estado == EstadoAportacion.Confirmada)),
            })
            .AsNoTracking()
            .ToListAsync(ct);

        return filas.Select(f => new ViajeConResumen(f.Viaje, f.Total, f.RolEnViaje, f.Aportaron)).ToList();
    }

    public Task<int> ContarAportaronAsync(int viajeId, CancellationToken ct = default) =>
        db.MiembrosViaje.CountAsync(m => m.ViajeId == viajeId
            && m.Viaje.Aportaciones.Any(a => a.UsuarioId == m.UsuarioId && a.Estado == EstadoAportacion.Confirmada), ct);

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
