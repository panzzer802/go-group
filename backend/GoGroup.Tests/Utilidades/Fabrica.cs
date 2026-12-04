using GoGroup.Api.Almacenamiento;
using GoGroup.Api.Data;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Security;
using GoGroup.Api.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace GoGroup.Tests.Utilidades;

/// <summary>Crea los objetos reales del backend sobre una base de datos EF Core InMemory aislada.</summary>
public static class Fabrica
{
    public const string ClaveJwtPruebas = "clave-de-pruebas-de-gogroup-con-mas-de-32-bytes!!";

    public static GoGroupDbContext CrearDb() =>
        new(new DbContextOptionsBuilder<GoGroupDbContext>()
            .UseInMemoryDatabase($"gogroup-{Guid.NewGuid()}")
            .Options);

    public static ViajeService CrearViajeService(GoGroupDbContext db, IAlmacenamientoArchivos? almacenamiento = null) =>
        new(new ViajeRepository(db), new MiembroViajeRepository(db), new CodigoInvitacionGenerador(), TimeProvider.System,
            new AportacionRepository(db), almacenamiento ?? new AlmacenamientoFalso());

    public static AuthService CrearAuthService(GoGroupDbContext db, IGoogleTokenValidator? google = null, string? correoInvitado = null) =>
        new(new UsuarioRepository(db),
            new PasswordHasher(),
            CrearJwt(),
            google ?? new GoogleFalso(null),
            TimeProvider.System,
            Options.Create(new DemoSettings { CorreoInvitado = correoInvitado }));

    public static JwtTokenGenerator CrearJwt() =>
        new(Options.Create(new JwtSettings { Key = ClaveJwtPruebas }), TimeProvider.System);

    /// <summary>Inserta un usuario directamente (sin pasar por BCrypt, para que las pruebas sean rápidas).</summary>
    public static async Task<Usuario> CrearUsuarioAsync(GoGroupDbContext db, string nombre)
    {
        var u = new Usuario
        {
            Nombre = nombre,
            Correo = $"{nombre.ToLowerInvariant()}-{Guid.NewGuid():N}@prueba.mx",
            ProveedorAuth = ProveedorAuth.Local,
            FechaRegistro = DateTime.UtcNow,
        };
        db.Usuarios.Add(u);
        await db.SaveChangesAsync();
        return u;
    }
}

/// <summary>Validador de Google falso: regresa el usuario indicado (o null = token inválido).</summary>
public sealed class GoogleFalso(GoogleUsuario? resultado, bool configurado = true) : IGoogleTokenValidator
{
    public bool Configurado => configurado;

    public Task<GoogleUsuario?> ValidarAsync(string idToken, CancellationToken ct = default) => Task.FromResult(resultado);
}
