using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Repositories;

public sealed class ItinerarioRepository(GoGroupDbContext db) : IItinerarioRepository
{
    public async Task<IReadOnlyList<Actividad>> ListarActividadesAsync(int viajeId, DateOnly? fecha, CancellationToken ct = default) =>
        await db.Actividades
            .Include(a => a.CreadoPor)
            .Include(a => a.Notas)
            .Where(a => a.ViajeId == viajeId && (fecha == null || a.Fecha == fecha))
            .OrderBy(a => a.Fecha).ThenBy(a => a.HoraInicio).ThenBy(a => a.Id)
            .AsNoTracking()
            .ToListAsync(ct);

    public Task<Actividad?> ObtenerActividadAsync(int id, CancellationToken ct = default) =>
        db.Actividades
            .Include(a => a.CreadoPor)
            .Include(a => a.Notas)
            .FirstOrDefaultAsync(a => a.Id == id, ct);

    public async Task AgregarActividadAsync(Actividad actividad, CancellationToken ct = default)
    {
        db.Actividades.Add(actividad);
        await db.SaveChangesAsync(ct);
    }

    public async Task EliminarActividadAsync(Actividad actividad, CancellationToken ct = default)
    {
        // Las notas se cargaron con Include: EF las borra en memoria (ClientCascade).
        db.Actividades.Remove(actividad);
        await db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<Nota>> ListarNotasAsync(int viajeId, int? actividadId, DateOnly? fecha, CancellationToken ct = default) =>
        await db.Notas
            .Include(n => n.Usuario)
            .Where(n => n.ViajeId == viajeId
                        && (actividadId == null || n.ActividadId == actividadId)
                        && (fecha == null || n.Fecha == fecha))
            .OrderBy(n => n.FechaCreacion).ThenBy(n => n.Id)
            .AsNoTracking()
            .ToListAsync(ct);

    public Task<Nota?> ObtenerNotaAsync(int id, CancellationToken ct = default) =>
        db.Notas.Include(n => n.Usuario).FirstOrDefaultAsync(n => n.Id == id, ct);

    public async Task AgregarNotaAsync(Nota nota, CancellationToken ct = default)
    {
        db.Notas.Add(nota);
        await db.SaveChangesAsync(ct);
    }

    public async Task EliminarNotaAsync(Nota nota, CancellationToken ct = default)
    {
        db.Notas.Remove(nota);
        await db.SaveChangesAsync(ct);
    }

    public Task GuardarCambiosAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}
