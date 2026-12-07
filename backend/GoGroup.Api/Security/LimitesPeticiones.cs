using System.Globalization;
using System.Threading.RateLimiting;
using GoGroup.Api.Common;
using Microsoft.AspNetCore.RateLimiting;

namespace GoGroup.Api.Security;

/// <summary>
/// Peticiones permitidas por minuto. Se cambian con la sección "Limites" o con variables de entorno:
/// para correr los scripts de verificación, Limites__Registro=1000.
/// </summary>
public sealed class LimitesSettings
{
    public const string Seccion = "Limites";
    public int Login { get; set; } = 10;
    public int Registro { get; set; } = 10;
    public int Invitado { get; set; } = 30;
    public int Unirse { get; set; } = 10;
    public int Subidas { get; set; } = 10;
    /// <summary>Búsquedas de lugares (RF-18): Nominatim solo admite 1 por segundo para todo el servidor.</summary>
    public int Lugares { get; set; } = 30;
}

/// <summary>
/// Límite de intentos: por IP en lo que no pide sesión (login, registro, demo) y por usuario en lo
/// demás. Al pasarse responde 429 DEMASIADOS_INTENTOS con el encabezado Retry-After.
/// Detrás de un proxy (producción) hace falta UseForwardedHeaders para ver la IP real.
/// </summary>
public static class LimitesPeticiones
{
    public const string Login = "login", Registro = "registro", Invitado = "invitado", Unirse = "unirse", Subidas = "subidas", Lugares = "lugares";

    public static IServiceCollection AgregarLimites(this IServiceCollection servicios, IConfiguration config)
    {
        var l = config.GetSection(LimitesSettings.Seccion).Get<LimitesSettings>() ?? new LimitesSettings();
        return servicios.AddRateLimiter(o =>
        {
            foreach (var (nombre, porMinuto) in new[]
                     { (Login, l.Login), (Registro, l.Registro), (Invitado, l.Invitado), (Unirse, l.Unirse), (Subidas, l.Subidas), (Lugares, l.Lugares) })
            {
                o.AddPolicy(nombre, ctx => RateLimitPartition.GetFixedWindowLimiter(
                    ctx.User.FindFirst(Claims.Id)?.Value ?? ctx.Connection.RemoteIpAddress?.ToString() ?? "desconocido",
                    _ => new FixedWindowRateLimiterOptions { PermitLimit = porMinuto, Window = TimeSpan.FromMinutes(1) }));
            }
            o.OnRejected = async (ctx, ct) =>
            {
                var espera = ctx.Lease.TryGetMetadata(MetadataName.RetryAfter, out var t) ? (int)Math.Ceiling(t.TotalSeconds) : 60;
                ctx.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                ctx.HttpContext.Response.Headers.RetryAfter = espera.ToString(CultureInfo.InvariantCulture);
                await ctx.HttpContext.Response.WriteAsJsonAsync(ApiResponse.Fallo(CodigosError.DemasiadosIntentos,
                    $"Demasiados intentos. Espera {espera} segundos y vuelve a probar."), ct);
            };
        });
    }
}
