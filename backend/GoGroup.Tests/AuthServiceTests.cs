using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Security;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;
using Microsoft.IdentityModel.JsonWebTokens;

namespace GoGroup.Tests;

/// <summary>Reglas de AuthService: BCrypt, contraseña segura, correo único, mensaje genérico y JWT.</summary>
public class AuthServiceTests
{
    private const string PasswordValida = "Viajes2026";

    [Fact]
    public async Task Registro_GuardaHashBCryptCosto12_NuncaTextoPlano()
    {
        await using var db = Fabrica.CrearDb();
        var auth = Fabrica.CrearAuthService(db);

        await auth.RegistrarAsync(new RegistroRequest("José Galván", "Jose@Correo.MX ", PasswordValida));

        var usuario = Assert.Single(db.Usuarios);
        Assert.Equal("jose@correo.mx", usuario.Correo); // normalizado
        Assert.NotEqual(PasswordValida, usuario.PasswordHash);
        Assert.StartsWith("$2", usuario.PasswordHash);
        Assert.Equal("12", usuario.PasswordHash!.Split('$')[2]); // factor de costo
        Assert.True(BCrypt.Net.BCrypt.Verify(PasswordValida, usuario.PasswordHash));
        Assert.Equal(ProveedorAuth.Local, usuario.ProveedorAuth);
        Assert.Equal(RolGlobal.Usuario, usuario.Rol);
    }

    [Theory]
    [InlineData("corta1")] // menos de 8
    [InlineData("soloLetrasAqui")] // sin número
    [InlineData("1234567890")] // sin letra
    public async Task Registro_PasswordDebil_LanzaPasswordDebil(string password)
    {
        await using var db = Fabrica.CrearDb();
        var auth = Fabrica.CrearAuthService(db);

        var ex = await Assert.ThrowsAsync<ValidacionException>(() =>
            auth.RegistrarAsync(new RegistroRequest("Jose", "jose@correo.mx", password)));

        Assert.Equal(CodigosError.PasswordDebil, ex.Codigo);
        Assert.Empty(db.Usuarios);
    }

    [Fact]
    public async Task Registro_CorreoDuplicado_LanzaConflicto()
    {
        await using var db = Fabrica.CrearDb();
        var auth = Fabrica.CrearAuthService(db);
        await auth.RegistrarAsync(new RegistroRequest("Jose", "jose@correo.mx", PasswordValida));

        var ex = await Assert.ThrowsAsync<ConflictoException>(() =>
            auth.RegistrarAsync(new RegistroRequest("Otro", "JOSE@correo.mx", PasswordValida)));

        Assert.Equal(CodigosError.CorreoDuplicado, ex.Codigo);
    }

    [Fact]
    public async Task Login_PasswordIncorrecta_Y_CorreoInexistente_DanElMismoMensajeGenerico()
    {
        await using var db = Fabrica.CrearDb();
        var auth = Fabrica.CrearAuthService(db);
        await auth.RegistrarAsync(new RegistroRequest("Jose", "jose@correo.mx", PasswordValida));

        var malPassword = await Assert.ThrowsAsync<NoAutorizadoException>(() =>
            auth.IniciarSesionAsync(new LoginRequest("jose@correo.mx", "Incorrecta99")));
        var noExiste = await Assert.ThrowsAsync<NoAutorizadoException>(() =>
            auth.IniciarSesionAsync(new LoginRequest("nadie@correo.mx", PasswordValida)));

        Assert.Equal(AuthService.MensajeCredencialesInvalidas, malPassword.Message);
        Assert.Equal(malPassword.Message, noExiste.Message);
        Assert.Equal(malPassword.Codigo, noExiste.Codigo);
    }

    [Fact]
    public async Task Login_Correcto_DevuelveJwtConIdCorreoYRolPor24Horas()
    {
        await using var db = Fabrica.CrearDb();
        var auth = Fabrica.CrearAuthService(db);
        var registro = await auth.RegistrarAsync(new RegistroRequest("Jose", "jose@correo.mx", PasswordValida));

        var login = await auth.IniciarSesionAsync(new LoginRequest(" JOSE@correo.mx", PasswordValida));

        var token = new JsonWebTokenHandler().ReadJsonWebToken(login.Token);
        Assert.Equal("HS256", token.Alg);
        Assert.Equal(registro.Usuario.Id.ToString(), token.Subject);
        Assert.Equal("jose@correo.mx", token.GetClaim(Claims.Correo).Value);
        Assert.Equal("Usuario", token.GetClaim(Claims.Rol).Value);
        var vigencia = token.ValidTo - token.IssuedAt;
        Assert.InRange(vigencia.TotalHours, 23.99, 24.01);
    }

    [Fact]
    public async Task Login_CuentaDesactivada_LanzaProhibido()
    {
        await using var db = Fabrica.CrearDb();
        var auth = Fabrica.CrearAuthService(db);
        await auth.RegistrarAsync(new RegistroRequest("Jose", "jose@correo.mx", PasswordValida));
        db.Usuarios.Single().Activo = false;
        await db.SaveChangesAsync();

        var ex = await Assert.ThrowsAsync<ProhibidoException>(() =>
            auth.IniciarSesionAsync(new LoginRequest("jose@correo.mx", PasswordValida)));

        Assert.Equal(CodigosError.CuentaDesactivada, ex.Codigo);
    }

    [Fact]
    public async Task Google_TokenValido_CreaCuentaGoogleSinPassword_YLaSegundaVezLaReutiliza()
    {
        await using var db = Fabrica.CrearDb();
        var google = new GoogleFalso(new GoogleUsuario("Amiga@Gmail.com", "Ana López", "https://foto.mx/ana.jpg", true));
        var auth = Fabrica.CrearAuthService(db, google);

        var primera = await auth.IniciarSesionConGoogleAsync("token");
        var segunda = await auth.IniciarSesionConGoogleAsync("token");

        var usuario = Assert.Single(db.Usuarios);
        Assert.Equal(ProveedorAuth.Google, usuario.ProveedorAuth);
        Assert.Null(usuario.PasswordHash);
        Assert.Equal("amiga@gmail.com", usuario.Correo);
        Assert.Equal(primera.Usuario.Id, segunda.Usuario.Id);
    }

    [Fact]
    public async Task Google_TokenInvalido_LanzaNoAutorizado()
    {
        await using var db = Fabrica.CrearDb();
        var auth = Fabrica.CrearAuthService(db, new GoogleFalso(null));

        var ex = await Assert.ThrowsAsync<NoAutorizadoException>(() => auth.IniciarSesionConGoogleAsync("token-falso"));

        Assert.Equal(CodigosError.GoogleTokenInvalido, ex.Codigo);
        Assert.Empty(db.Usuarios);
    }
}
