using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Repositories;

public sealed class EquipajeRepository(GoGroupDbContext db) : IEquipajeRepository
{
    public async Task<IReadOnlyList<ArticuloEquipaje>> ListarAsync(int viajeId, CancellationToken ct = default) =>
        await db.ArticulosEquipaje
            .Include(a => a.AsignadoA)
            .Include(a => a.CreadoPor)
            .Where(a => a.ViajeId == viajeId)
            .OrderBy(a => a.Id)
            .AsNoTracking()
            .ToListAsync(ct);

    public Task<int> ContarAsync(int viajeId, CancellationToken ct = default) =>
        db.ArticulosEquipaje.CountAsync(a => a.ViajeId == viajeId, ct);

    public Task<ArticuloEquipaje?> ObtenerAsync(int id, CancellationToken ct = default) =>
        db.ArticulosEquipaje
            .Include(a => a.AsignadoA)
            .Include(a => a.CreadoPor)
            .FirstOrDefaultAsync(a => a.Id == id, ct);

    public async Task AgregarAsync(ArticuloEquipaje articulo, CancellationToken ct = default)
    {
        db.ArticulosEquipaje.Add(articulo);
        await db.SaveChangesAsync(ct);
    }

    public async Task EliminarAsync(ArticuloEquipaje articulo, CancellationToken ct = default)
    {
        db.ArticulosEquipaje.Remove(articulo);
        await db.SaveChangesAsync(ct);
    }

    public Task GuardarCambiosAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}
