using GoGroup.Api.Security;
using Microsoft.EntityFrameworkCore;

namespace GoGroup.Api.Data.Seed;

/// <summary>Configuración de la semilla: Seed:AdminPassword (user-secrets) o Seed__AdminPassword (variable de entorno).</summary>
public sealed class SeedSettings
{
    public const string Seccion = "Seed";
    public string? AdminPassword { get; set; }
}

public enum ResultadoSemillaAdmin { SinAdministrador, SinCambios, Actualizada, Deshabilitada, PasswordDebil }

/// <summary>
/// Contraseña del administrador semilla. La migración Inicial insertó al administrador con un hash
/// fijo (HasData necesita valores constantes) cuya contraseña quedó en el historial del repositorio.
/// Al arrancar, la API:
/// - Si hay Seed:AdminPassword (mínimo 12 caracteres con letras y números) y el hash guardado no
///   corresponde a ella, guarda el hash nuevo (BCrypt costo 12).
/// - Si no hay contraseña configurada (o es débil) y el administrador conserva el hash de la
///   migración, lo borra: nadie puede entrar con la contraseña antigua.
/// La contraseña nunca está en el código ni en el repositorio.
/// </summary>
public static class SemillaAdministrador
{
    public static bool EsFuerte(string password) =>
        password.Length >= 12 && password.Any(char.IsLetter) && password.Any(char.IsDigit);

    public static async Task<ResultadoSemillaAdmin> AplicarAsync(GoGroupDbContext db, IPasswordHasher hasher, string? password, CancellationToken ct = default)
    {
        var admin = await db.Usuarios.FirstOrDefaultAsync(u => u.Correo == SeedData.AdminCorreo, ct);
        if (admin is null) return ResultadoSemillaAdmin.SinAdministrador;

        if (string.IsNullOrWhiteSpace(password) || !EsFuerte(password))
        {
            if (admin.PasswordHash == SeedData.HashDeLaMigracion)
            {
                admin.PasswordHash = null; // inicio de sesión con contraseña deshabilitado hasta configurarla
                await db.SaveChangesAsync(ct);
                return ResultadoSemillaAdmin.Deshabilitada;
            }
            return string.IsNullOrWhiteSpace(password) ? ResultadoSemillaAdmin.SinCambios : ResultadoSemillaAdmin.PasswordDebil;
        }

        if (admin.PasswordHash is not null && hasher.Verificar(password, admin.PasswordHash))
            return ResultadoSemillaAdmin.SinCambios;

        admin.PasswordHash = hasher.Hash(password);
        await db.SaveChangesAsync(ct);
        return ResultadoSemillaAdmin.Actualizada;
    }
}
