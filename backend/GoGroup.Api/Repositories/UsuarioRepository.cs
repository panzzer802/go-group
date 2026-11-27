using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Repositories;

public sealed class UsuarioRepository(GoGroupDbContext db) : IUsuarioRepository
{
    public Task<Usuario?> ObtenerPorIdAsync(int id, CancellationToken ct = default) =>
        db.Usuarios.FirstOrDefaultAsync(u => u.Id == id, ct);

    public Task<Usuario?> ObtenerPorCorreoAsync(string correo, CancellationToken ct = default) =>
        db.Usuarios.FirstOrDefaultAsync(u => u.Correo == correo, ct);

    public Task<bool> ExisteCorreoAsync(string correo, CancellationToken ct = default) =>
        db.Usuarios.AnyAsync(u => u.Correo == correo, ct);

    public async Task AgregarAsync(Usuario usuario, CancellationToken ct = default)
    {
        db.Usuarios.Add(usuario);
        await db.SaveChangesAsync(ct);
    }

    public Task GuardarCambiosAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);
}
