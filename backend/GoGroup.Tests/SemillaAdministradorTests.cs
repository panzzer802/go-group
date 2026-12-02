using GoGroup.Api.Data;
using GoGroup.Api.Data.Seed;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Security;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>La contraseña del administrador semilla sale de Seed:AdminPassword, nunca del código.</summary>
public class SemillaAdministradorTests
{
    // Contraseña inventada solo para la prueba (no es la de ningún entorno).
    private const string Nueva = "Prueba-Semilla-2026";

    private static async Task<Usuario> AdminConHashDeLaMigracionAsync(GoGroupDbContext db)
    {
        var admin = new Usuario
        {
            Nombre = "Administrador GO-GROUP",
            Correo = SeedData.AdminCorreo,
            PasswordHash = SeedData.HashDeLaMigracion,
            Rol = RolGlobal.Admin,
            ProveedorAuth = ProveedorAuth.Local,
            FechaRegistro = DateTime.UtcNow,
        };
        db.Usuarios.Add(admin);
        await db.SaveChangesAsync();
        return admin;
    }

    [Fact]
    public async Task ConPasswordConfigurada_ReemplazaElHashDeLaMigracion_YElLoginLaAcepta()
    {
        await using var db = Fabrica.CrearDb();
        await AdminConHashDeLaMigracionAsync(db);
        var hasher = new PasswordHasher();

        var r = await SemillaAdministrador.AplicarAsync(db, hasher, Nueva);
        var login = await Fabrica.CrearAuthService(db).IniciarSesionAsync(new GoGroup.Api.DTOs.Requests.LoginRequest(SeedData.AdminCorreo, Nueva));

        Assert.Equal(ResultadoSemillaAdmin.Actualizada, r);
        Assert.NotEqual(SeedData.HashDeLaMigracion, db.Usuarios.Single().PasswordHash);
        Assert.Equal(RolGlobal.Admin, login.Usuario.Rol);
        // La segunda vez no cambia nada (el hash ya corresponde a la contraseña).
        Assert.Equal(ResultadoSemillaAdmin.SinCambios, await SemillaAdministrador.AplicarAsync(db, hasher, Nueva));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("corta1")] // débil: menos de 12 caracteres
    public async Task SinPasswordValida_DeshabilitaElHashDeLaMigracion(string? configurada)
    {
        await using var db = Fabrica.CrearDb();
        await AdminConHashDeLaMigracionAsync(db);

        var r = await SemillaAdministrador.AplicarAsync(db, new PasswordHasher(), configurada);

        Assert.Equal(ResultadoSemillaAdmin.Deshabilitada, r);
        Assert.Null(db.Usuarios.Single().PasswordHash);
    }
}
