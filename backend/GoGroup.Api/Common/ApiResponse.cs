namespace GoGroup.Api.Common;

/// <summary>Detalle de un error en la respuesta estándar.</summary>
public sealed record ApiError(string Code, string Message);

/// <summary>
/// Respuesta estándar de la API (sección 2.3 del documento):
/// { "success": true|false, "data": ..., "error": { "code", "message" } | null }.
/// </summary>
public sealed record ApiResponse<T>(bool Success, T? Data, ApiError? Error)
{
    public static ApiResponse<T> Ok(T data) => new(true, data, null);
}

/// <summary>Atajos para construir respuestas sin repetir el tipo genérico.</summary>
public static class ApiResponse
{
    public static ApiResponse<T> Ok<T>(T data) => ApiResponse<T>.Ok(data);

    public static ApiResponse<object> Fallo(string code, string message) => new(false, null, new ApiError(code, message));
}
