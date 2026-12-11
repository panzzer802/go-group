using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Repositories.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>La respuesta de la IA no cumple las reglas; el mensaje es el motivo que se le devuelve al reintentar.</summary>
internal sealed class RespuestaIAInvalidaException(string motivo) : Exception(motivo);

/// <summary>
/// Reglas comunes de las llamadas a la IA (RF-23 y RF-24): tiempo límite total, un reintento si la
/// respuesta no es válida (diciéndole a la IA qué falló) y errores claros (503) que no descuentan el uso.
/// </summary>
internal static class LlamadaIA
{
    public const int Intentos = 2;

    public static async Task<T> GenerarAsync<T>(
        IModeloIA modelo, string sistema, string mensaje, IReadOnlyDictionary<string, System.Text.Json.JsonElement> esquema, int maxTokens,
        int segundosLimite, Func<RespuestaModeloIA, T> validar, List<RespuestaModeloIA> respuestas, ILogger log, CancellationToken ct)
    {
        var segundos = Math.Max(1, segundosLimite);
        using var limite = CancellationTokenSource.CreateLinkedTokenSource(ct);
        limite.CancelAfter(TimeSpan.FromSeconds(segundos));

        string? error = null;
        for (var intento = 1; intento <= Intentos; intento++)
        {
            var texto = error is null ? mensaje
                : $"{mensaje}\n\nTu respuesta anterior no fue válida ({error}). Responde de nuevo cumpliendo todas las reglas.";
            RespuestaModeloIA respuesta;
            try
            {
                respuesta = await modelo.GenerarJsonAsync(sistema, texto, esquema, maxTokens, limite.Token);
            }
            catch (OperationCanceledException) when (!ct.IsCancellationRequested)
            {
                throw new ServicioNoDisponibleException(CodigosError.IANoDisponible,
                    $"La IA tardó más de {segundos} segundos en responder. Intenta de nuevo en un momento; no se descontó de tus usos del día.");
            }
            catch (Exception ex) when (ex is not OperationCanceledException and not AppException)
            {
                // El detalle (sin la clave) queda en el log; la app recibe un mensaje claro.
                log.LogWarning("Falló la llamada a la IA ({Tipo}): {Mensaje}", ex.GetType().Name, ex.Message);
                throw new ServicioNoDisponibleException(CodigosError.IANoDisponible,
                    "No se pudo contactar al servicio de IA. Revisa la conexión del servidor e intenta de nuevo; no se descontó de tus usos del día.");
            }
            respuestas.Add(respuesta);

            try
            {
                if (respuesta.MotivoFin == "max_tokens") throw new RespuestaIAInvalidaException("la respuesta quedó incompleta");
                if (respuesta.MotivoFin == "refusal") throw new RespuestaIAInvalidaException("la petición fue rechazada");
                if (respuesta.Json is null) throw new RespuestaIAInvalidaException("no hubo respuesta");
                return validar(respuesta);
            }
            catch (RespuestaIAInvalidaException ex)
            {
                error = ex.Message;
                log.LogWarning("Respuesta de la IA inválida (intento {Intento} de {Total}): {Motivo}", intento, Intentos, ex.Message);
            }
        }
        throw new ServicioNoDisponibleException(CodigosError.IARespuestaInvalida,
            "La IA no generó una respuesta válida esta vez. Intenta de nuevo; no se descontó de tus usos del día.");
    }
}
