using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Repositories;

public sealed class AportacionRepository(GoGroupDbContext db) : IAportacionRepository
{
    public async Task<IReadOnlyList<Aportacion>> ListarAsync(int viajeId, CancellationToken ct = default) =>
        await db.Aportaciones
            .Include(a => a.Usuario)
            .Where(a => a.ViajeId == viajeId)
            .OrderByDescending(a => a.Fecha).ThenByDescending(a => a.Id)
            .AsNoTracking()
            .ToListAsync(ct);

    public Task<Aportacion?> ObtenerAsync(int id, CancellationToken ct = default) =>
        db.Aportaciones.Include(a => a.Usuario).FirstOrDefaultAsync(a => a.Id == id, ct);

    public async Task AgregarAsync(Aportacion aportacion, CancellationToken ct = default)
    {
        db.Aportaciones.Add(aportacion);
        await db.SaveChangesAsync(ct);
    }

    public async Task EliminarAsync(Aportacion aportacion, CancellationToken ct = default)
    {
        db.Aportaciones.Remove(aportacion);
        await db.SaveChangesAsync(ct);
    }

    public Task GuardarCambiosAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}

public sealed class PaseListaRepository(GoGroupDbContext db) : IPaseListaRepository
{
    public Task<PaseLista?> ObtenerUltimoAsync(int viajeId, CancellationToken ct = default) =>
        db.PasesLista
            .Include(p => p.CreadoPor)
            .Include(p => p.Confirmaciones).ThenInclude(c => c.Usuario)
            .Where(p => p.ViajeId == viajeId)
            .OrderByDescending(p => p.FechaHora).ThenByDescending(p => p.Id)
            .AsNoTracking()
            .FirstOrDefaultAsync(ct);

    public Task<PaseLista?> ObtenerAsync(int id, CancellationToken ct = default) =>
        db.PasesLista
            .Include(p => p.CreadoPor)
            .Include(p => p.Confirmaciones).ThenInclude(c => c.Usuario)
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id, ct);

    public async Task AgregarAsync(PaseLista pase, CancellationToken ct = default)
    {
        db.PasesLista.Add(pase); // EF inserta también la confirmación de quien lo lanza
        await db.SaveChangesAsync(ct);
    }

    public async Task<bool> AgregarConfirmacionAsync(ConfirmacionPase confirmacion, CancellationToken ct = default)
    {
        db.ConfirmacionesPase.Add(confirmacion);
        try
        {
            await db.SaveChangesAsync(ct);
            return true;
        }
        catch (DbUpdateException)
        {
            // Dos toques al mismo tiempo: la llave (PaseListaId, UsuarioId) rechaza la segunda.
            db.Entry(confirmacion).State = EntityState.Detached;
            return false;
        }
    }
}

public sealed class AdminRepository(GoGroupDbContext db) : IAdminRepository
{
    public async Task<IReadOnlyList<Usuario>> BuscarUsuariosAsync(string? texto, int maximo, CancellationToken ct = default) =>
        await db.Usuarios
            .Where(u => texto == null || u.Nombre.Contains(texto) || u.Correo.Contains(texto))
            .OrderByDescending(u => u.FechaRegistro).ThenByDescending(u => u.Id)
            .Take(maximo)
            .AsNoTracking()
            .ToListAsync(ct);

    public Task<Usuario?> ObtenerUsuarioAsync(int id, CancellationToken ct = default) =>
        db.Usuarios.FirstOrDefaultAsync(u => u.Id == id, ct);

    public async Task<IReadOnlyList<PlantillaCatalogo>> ListarPlantillasAsync(CancellationToken ct = default) =>
        await db.PlantillasCatalogo
            .Include(p => p.Actividades)
            .OrderByDescending(p => p.Activa).ThenBy(p => p.Titulo)
            .AsNoTracking()
            .ToListAsync(ct);

    public Task<PlantillaCatalogo?> ObtenerPlantillaAsync(int id, CancellationToken ct = default) =>
        db.PlantillasCatalogo.Include(p => p.Actividades).FirstOrDefaultAsync(p => p.Id == id, ct);

    public async Task AgregarPlantillaAsync(PlantillaCatalogo plantilla, CancellationToken ct = default)
    {
        db.PlantillasCatalogo.Add(plantilla);
        await db.SaveChangesAsync(ct);
    }

    public async Task EliminarPlantillaAsync(PlantillaCatalogo plantilla, CancellationToken ct = default)
    {
        db.PlantillasCatalogo.Remove(plantilla); // cascada a ActividadesPlantilla; SET NULL en Viajes.PlantillaId
        await db.SaveChangesAsync(ct);
    }

    public Task GuardarCambiosAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}
