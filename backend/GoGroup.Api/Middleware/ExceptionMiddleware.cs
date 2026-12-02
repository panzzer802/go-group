using System.Net;
using System.Text.Json;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.Extensions.Options;

namespace GoGroup.Api.Middleware;

/// <summary>
/// Captura TODAS las excepciones y las convierte en una respuesta ApiResponse:
/// - AppException (negocio) → 400/401/403/404/409 con su código y mensaje.
/// - Cualquier otra → 500 con un mensaje genérico; el detalle solo se escribe en el log.
/// </summary>
public sealed class ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> log, IOptions<JsonOptions> json)
{
    private readonly JsonSerializerOptions _json = json.Value.SerializerOptions;

    public async Task InvokeAsync(HttpContext ctx)
    {
        try
        {
            await next(ctx);
        }
        catch (AppException ex)
        {
            log.LogInformation("Regla de negocio: {Codigo} ({Status}) en {Ruta}", ex.Codigo, (int)ex.Status, ctx.Request.Path);
            await EscribirAsync(ctx, ex.Status, ex.Codigo, ex.Message);
        }
        catch (OperationCanceledException) when (ctx.RequestAborted.IsCancellationRequested)
        {
            // El cliente cerró la conexión: no hay a quién responder.
        }
        catch (Exception ex)
        {
            log.LogError(ex, "Error no controlado en {Metodo} {Ruta}", ctx.Request.Method, ctx.Request.Path);
            await EscribirAsync(ctx, HttpStatusCode.InternalServerError, CodigosError.ErrorInterno,
                "Ocurrió un error inesperado. Intenta de nuevo más tarde.");
        }
    }

    private async Task EscribirAsync(HttpContext ctx, HttpStatusCode status, string codigo, string mensaje)
    {
        if (ctx.Response.HasStarted) return;
        ctx.Response.Clear();
        ctx.Response.StatusCode = (int)status;
        ctx.Response.ContentType = "application/json; charset=utf-8";
        await JsonSerializer.SerializeAsync(ctx.Response.Body, ApiResponse.Fallo(codigo, mensaje), _json);
    }
}
