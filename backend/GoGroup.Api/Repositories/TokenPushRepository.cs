using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Repositories;

public sealed class TokenPushRepository(GoGroupDbContext db) : ITokenPushRepository
{
    public async Task GuardarAsync(int usuarioId, string token, DateTime ahora, CancellationToken ct = default)
    {
        var existente = await db.TokensPush.FirstOrDefaultAsync(t => t.Token == token, ct);
        if (existente is null) db.TokensPush.Add(new TokenPush { UsuarioId = usuarioId, Token = token, FechaActualizacion = ahora });
        else
        {
            existente.UsuarioId = usuarioId;
            existente.FechaActualizacion = ahora;
        }
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException) when (existente is null)
        {
            // Dos registros del mismo token al mismo tiempo: el índice único deja pasar solo uno.
            db.ChangeTracker.Clear();
        }
    }

    public async Task EliminarAsync(int usuarioId, string token, CancellationToken ct = default)
    {
        db.TokensPush.RemoveRange(await db.TokensPush.Where(t => t.UsuarioId == usuarioId && t.Token == token).ToListAsync(ct));
        await db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<string>> ListarDeViajeAsync(int viajeId, int? excluirUsuarioId, IReadOnlyCollection<int>? soloUsuarios, CancellationToken ct = default) =>
        await db.TokensPush
            .Where(t => db.MiembrosViaje.Any(m => m.ViajeId == viajeId && m.UsuarioId == t.UsuarioId))
            .Where(t => excluirUsuarioId == null || t.UsuarioId != excluirUsuarioId)
            .Where(t => soloUsuarios == null || soloUsuarios.Contains(t.UsuarioId))
            .Where(t => t.Usuario.Activo)
            .Select(t => t.Token)
            .ToListAsync(ct);

    public async Task EliminarTokensAsync(IReadOnlyCollection<string> tokens, CancellationToken ct = default)
    {
        db.TokensPush.RemoveRange(await db.TokensPush.Where(t => tokens.Contains(t.Token)).ToListAsync(ct));
        await db.SaveChangesAsync(ct);
    }
}
