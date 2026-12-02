using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Repositories;

public sealed class CatalogoRepository(GoGroupDbContext db) : ICatalogoRepository
{
    public async Task<IReadOnlyList<PlantillaCatalogo>> ListarAsync(int? personas, int? diasMin, int? diasMax, CancellationToken ct = default) =>
        await db.PlantillasCatalogo
            .Include(p => p.Actividades)
            .Where(p => p.Activa
                        && (personas == null || (p.PersonasMin <= personas && p.PersonasMax >= personas))
                        && (diasMin == null || p.DuracionDias >= diasMin)
                        && (diasMax == null || p.DuracionDias <= diasMax))
            .OrderBy(p => p.CostoEstimadoPorPersona).ThenBy(p => p.Titulo)
            .AsNoTracking()
            .ToListAsync(ct);

    public Task<PlantillaCatalogo?> ObtenerAsync(int id, CancellationToken ct = default) =>
        db.PlantillasCatalogo
            .Include(p => p.Actividades.OrderBy(a => a.Dia).ThenBy(a => a.Hora))
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id, ct);
}

public sealed class VotacionRepository(GoGroupDbContext db) : IVotacionRepository
{
    public async Task<IReadOnlyList<Votacion>> ListarAsync(int viajeId, CancellationToken ct = default) =>
        await db.Votaciones
            .Include(v => v.CreadaPor)
            .Include(v => v.Opciones)
            .Include(v => v.Votos)
            .Where(v => v.ViajeId == viajeId)
            .OrderByDescending(v => v.Abierta).ThenByDescending(v => v.Id)
            .AsNoTracking()
            .ToListAsync(ct);

    public Task<Votacion?> ObtenerAsync(int id, CancellationToken ct = default) =>
        db.Votaciones
            .Include(v => v.CreadaPor)
            .Include(v => v.Opciones)
            .Include(v => v.Votos)
            .FirstOrDefaultAsync(v => v.Id == id, ct);

    public async Task AgregarAsync(Votacion votacion, CancellationToken ct = default)
    {
        db.Votaciones.Add(votacion); // EF inserta también sus opciones
        await db.SaveChangesAsync(ct);
    }

    public async Task<bool> AgregarVotoAsync(Voto voto, CancellationToken ct = default)
    {
        db.Votos.Add(voto);
        try
        {
            await db.SaveChangesAsync(ct);
            return true;
        }
        catch (DbUpdateException)
        {
            // Dos toques al mismo tiempo: el índice único (VotacionId, UsuarioId) rechaza el segundo voto.
            db.Entry(voto).State = EntityState.Detached;
            return false;
        }
    }

    public Task GuardarCambiosAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}
