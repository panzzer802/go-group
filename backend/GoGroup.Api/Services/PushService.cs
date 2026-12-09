using System.Text.RegularExpressions;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>Registrar o quitar el token de notificaciones del dispositivo (RF-19).</summary>
public sealed partial class PushService(ITokenPushRepository tokens, TimeProvider reloj) : IPushService
{
    // Formato de los tokens de Expo: ExponentPushToken[xxxxxxxx] (o ExpoPushToken[...]).
    [GeneratedRegex(@"^Expo(nent)?PushToken\[[A-Za-z0-9_\-]{10,180}\]$")]
    private static partial Regex FormatoToken();

    public async Task RegistrarAsync(int usuarioId, string? token, CancellationToken ct = default) =>
        await tokens.GuardarAsync(usuarioId, Validar(token), reloj.GetUtcNow().UtcDateTime, ct);

    public async Task QuitarAsync(int usuarioId, string? token, CancellationToken ct = default) =>
        await tokens.EliminarAsync(usuarioId, Validar(token), ct);

    private static string Validar(string? token)
    {
        var t = token?.Trim() ?? string.Empty;
        if (!FormatoToken().IsMatch(t))
            throw new ValidacionException(CodigosError.TokenPushInvalido, "El token de notificaciones no tiene el formato de Expo (ExponentPushToken[…]).");
        return t;
    }
}
