using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.Extensions.Options;

namespace GoGroup.Api.Services;

/// <summary>
/// "Probar la demo". CorreoInvitado es la cuenta ficticia con la que entra el invitado. Solo se define
/// en los perfiles de desarrollo (launchSettings.json); en producción queda vacío y la demo no existe.
/// </summary>
public sealed class DemoSettings
{
    public const string Seccion = "Demo";
    public string? CorreoInvitado { get; set; }
}

/// <summary>Registro, inicio de sesión con correo, con Google y como invitado de la demo.</summary>
public sealed class AuthService(
    IUsuarioRepository usuarios,
    IPasswordHasher hasher,
    IJwtTokenGenerator jwt,
    IGoogleTokenValidator google,
    TimeProvider reloj,
    IOptions<DemoSettings> demo) : IAuthService
{
    /// <summary>Mensaje genérico: no revela si falló el correo o la contraseña (sección 2.6).</summary>
    public const string MensajeCredencialesInvalidas = "Correo o contraseña incorrectos.";

    // Hash de relleno: si el correo no existe se verifica contra él para que la respuesta
    // tarde lo mismo y no se pueda adivinar qué correos están registrados midiendo el tiempo.
    private static readonly string HashRelleno = BCrypt.Net.BCrypt.HashPassword("relleno-gogroup", PasswordHasher.Costo);

    public async Task<AuthResponse> RegistrarAsync(RegistroRequest req, CancellationToken ct = default)
    {
        var correo = NormalizarCorreo(req.Correo);
        ValidarPassword(req.Password);

        if (await usuarios.ExisteCorreoAsync(correo, ct))
            throw new ConflictoException(CodigosError.CorreoDuplicado, "Ya existe una cuenta con ese correo.");

        var usuario = new Usuario
        {
            Nombre = req.Nombre.Trim(),
            Correo = correo,
            PasswordHash = hasher.Hash(req.Password),
            ProveedorAuth = ProveedorAuth.Local,
            Rol = RolGlobal.Usuario,
            Activo = true,
            FechaRegistro = reloj.GetUtcNow().UtcDateTime,
        };
        // Dos registros al mismo tiempo pasan la revisión de arriba: el índice único rechaza al segundo.
        if (!await usuarios.AgregarAsync(usuario, ct))
            throw new ConflictoException(CodigosError.CorreoDuplicado, "Ya existe una cuenta con ese correo.");
        return CrearRespuesta(usuario);
    }

    public async Task<AuthResponse> IniciarSesionAsync(LoginRequest req, CancellationToken ct = default)
    {
        var usuario = await usuarios.ObtenerPorCorreoAsync(NormalizarCorreo(req.Correo), ct);

        if (usuario?.PasswordHash is null)
        {
            hasher.Verificar(req.Password, HashRelleno); // mismo tiempo de respuesta
            throw CredencialesInvalidas();
        }
        if (!hasher.Verificar(req.Password, usuario.PasswordHash))
            throw CredencialesInvalidas();
        if (!usuario.Activo)
            throw new ProhibidoException(CodigosError.CuentaDesactivada, "Tu cuenta está desactivada. Contacta al equipo de GO-GROUP.");

        return CrearRespuesta(usuario);
    }

    public async Task<AuthResponse> IniciarSesionConGoogleAsync(string idToken, CancellationToken ct = default)
    {
        if (!google.Configurado)
            throw new ValidacionException(CodigosError.GoogleNoConfigurado, "El inicio de sesión con Google no está configurado en el servidor.");

        var datos = await google.ValidarAsync(idToken, ct);
        if (datos is null || !datos.CorreoVerificado)
            throw new NoAutorizadoException(CodigosError.GoogleTokenInvalido, "No pudimos verificar tu cuenta de Google. Intenta de nuevo.");

        var correo = NormalizarCorreo(datos.Correo);
        var usuario = await usuarios.ObtenerPorCorreoAsync(correo, ct);

        if (usuario is null)
        {
            // Cuenta nueva creada con Google: sin contraseña.
            usuario = new Usuario
            {
                Nombre = Recortar(datos.Nombre, 80),
                Correo = correo,
                PasswordHash = null,
                ProveedorAuth = ProveedorAuth.Google,
                FotoUrl = datos.FotoUrl is { Length: <= 300 } ? datos.FotoUrl : null,
                Rol = RolGlobal.Usuario,
                Activo = true,
                FechaRegistro = reloj.GetUtcNow().UtcDateTime,
            };
            if (!await usuarios.AgregarAsync(usuario, ct))
                throw new ConflictoException(CodigosError.CorreoDuplicado, "Tu cuenta se estaba creando en otro dispositivo. Intenta de nuevo.");
        }
        else
        {
            // Vincular: la cuenta ya existía con el mismo correo (verificado por Google).
            if (!usuario.Activo)
                throw new ProhibidoException(CodigosError.CuentaDesactivada, "Tu cuenta está desactivada. Contacta al equipo de GO-GROUP.");
            if (usuario.FotoUrl is null && datos.FotoUrl is { Length: <= 300 })
            {
                usuario.FotoUrl = datos.FotoUrl;
                await usuarios.GuardarCambiosAsync(ct);
            }
        }

        return CrearRespuesta(usuario);
    }

    public async Task<AuthResponse> EntrarComoInvitadoAsync(CancellationToken ct = default)
    {
        var correo = demo.Value.CorreoInvitado;
        var usuario = string.IsNullOrWhiteSpace(correo) ? null : await usuarios.ObtenerPorCorreoAsync(NormalizarCorreo(correo), ct);
        if (usuario is not { Activo: true, Rol: RolGlobal.Usuario })
            throw new NoEncontradoException(CodigosError.DemoNoDisponible, "La demo no está disponible en este momento.");

        var (token, expira) = jwt.Generar(usuario, soloLectura: true);
        return new AuthResponse(token, expira, usuario.ARespuesta(), SoloLectura: true);
    }

    /// <summary>Regla de contraseña: mínimo 8 caracteres, al menos una letra y un número.</summary>
    public static void ValidarPassword(string password)
    {
        if (password.Length < 8 || !password.Any(char.IsLetter) || !password.Any(char.IsDigit))
            throw new ValidacionException(CodigosError.PasswordDebil,
                "La contraseña debe tener al menos 8 caracteres, con al menos una letra y un número.");
    }

    private AuthResponse CrearRespuesta(Usuario usuario)
    {
        var (token, expira) = jwt.Generar(usuario);
        return new AuthResponse(token, expira, usuario.ARespuesta());
    }

    private static string NormalizarCorreo(string correo) => correo.Trim().ToLowerInvariant();

    private static string Recortar(string texto, int max) => texto.Length <= max ? texto : texto[..max];

    private static NoAutorizadoException CredencialesInvalidas() =>
        new(CodigosError.CredencialesInvalidas, MensajeCredencialesInvalidas);
}
