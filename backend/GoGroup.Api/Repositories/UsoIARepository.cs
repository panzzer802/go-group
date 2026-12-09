using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Repositories;

public sealed class UsoIARepository(GoGroupDbContext db) : IUsoIARepository
{
    public Task<int> ContarDesdeAsync(int usuarioId, FuncionIA funcion, DateTime desdeUtc, CancellationToken ct = default) =>
        db.UsosIA.CountAsync(u => u.UsuarioId == usuarioId && u.Funcion == funcion && u.Fecha >= desdeUtc, ct);

    public async Task AgregarAsync(UsoIA uso, CancellationToken ct = default)
    {
        db.UsosIA.Add(uso);
        await db.SaveChangesAsync(ct);
    }

    public Task GuardarCambiosAsync(CancellationToken ct = default) => db.SaveChangesAsync(ct);

    public async Task EliminarAsync(UsoIA uso, CancellationToken ct = default)
    {
        db.UsosIA.Remove(uso);
        await db.SaveChangesAsync(ct);
    }
}
