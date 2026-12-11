using System.Net;

namespace GoGroup.Api.Common.Exceptions;

/// <summary>
/// Excepción base de negocio. Los Services la lanzan y ExceptionMiddleware la traduce a
/// una respuesta ApiResponse con el código HTTP correspondiente.
/// </summary>
public abstract class AppException(HttpStatusCode status, string codigo, string mensaje) : Exception(mensaje)
{
    public HttpStatusCode Status { get; } = status;
    public string Codigo { get; } = codigo;
}

/// <summary>400: datos inválidos o regla de negocio incumplida (p. ej. fechas al revés).</summary>
public sealed class ValidacionException(string codigo, string mensaje)
    : AppException(HttpStatusCode.BadRequest, codigo, mensaje);

/// <summary>401: credenciales incorrectas o token externo inválido.</summary>
public sealed class NoAutorizadoException(string codigo, string mensaje)
    : AppException(HttpStatusCode.Unauthorized, codigo, mensaje);

/// <summary>403: el usuario no tiene permiso (no es integrante, no es organizador…).</summary>
public sealed class ProhibidoException(string codigo, string mensaje)
    : AppException(HttpStatusCode.Forbidden, codigo, mensaje);

/// <summary>404: el recurso no existe.</summary>
public sealed class NoEncontradoException(string codigo, string mensaje)
    : AppException(HttpStatusCode.NotFound, codigo, mensaje);

/// <summary>409: conflicto con el estado actual (correo duplicado, viaje lleno, ya es miembro…).</summary>
public sealed class ConflictoException(string codigo, string mensaje)
    : AppException(HttpStatusCode.Conflict, codigo, mensaje);

/// <summary>503: un servicio externo no responde y no hay datos guardados que entregar.</summary>
public sealed class ServicioNoDisponibleException(string codigo, string mensaje)
    : AppException(HttpStatusCode.ServiceUnavailable, codigo, mensaje);

/// <summary>429: se alcanzó un límite de uso (p. ej. las generaciones con IA del día).</summary>
public sealed class LimiteExcedidoException(string codigo, string mensaje)
    : AppException(HttpStatusCode.TooManyRequests, codigo, mensaje);
