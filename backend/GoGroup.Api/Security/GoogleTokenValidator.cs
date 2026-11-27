using Google.Apis.Auth;
using Microsoft.Extensions.Options;

namespace GoGroup.Api.Security;

/// <summary>Datos que nos interesan del id_token de Google ya validado.</summary>
public sealed record GoogleUsuario(string Correo, string Nombre, string? FotoUrl, bool CorreoVerificado);

public interface IGoogleTokenValidator
{
    bool Configurado { get; }

    /// <summary>Valida firma, emisor, expiración y audiencia del id_token. Regresa null si no es válido.</summary>
    Task<GoogleUsuario?> ValidarAsync(string idToken, CancellationToken ct = default);
}

/// <summary>Validación del id_token con la librería oficial Google.Apis.Auth (nunca solo en el cliente).</summary>
public sealed class GoogleTokenValidator(IOptions<GoogleSettings> opciones, ILogger<GoogleTokenValidator> log) : IGoogleTokenValidator
{
    private readonly string[] _audiencias = opciones.Value.Audiencias();

    public bool Configurado => _audiencias.Length > 0;

    public async Task<GoogleUsuario?> ValidarAsync(string idToken, CancellationToken ct = default)
    {
        try
        {
            var payload = await GoogleJsonWebSignature.ValidateAsync(idToken, new GoogleJsonWebSignature.ValidationSettings
            {
                Audience = _audiencias,
            });
            return new GoogleUsuario(payload.Email, payload.Name ?? payload.Email, payload.Picture, payload.EmailVerified);
        }
        catch (InvalidJwtException ex)
        {
            log.LogWarning("id_token de Google rechazado: {Motivo}", ex.Message);
            return null;
        }
    }
}
