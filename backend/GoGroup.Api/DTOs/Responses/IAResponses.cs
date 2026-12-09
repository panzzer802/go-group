namespace GoGroup.Api.DTOs.Responses;

/// <summary>
/// Una actividad propuesta por la IA (RF-23). Tiene los mismos campos que ActividadRequest para que la
/// app la mande tal cual a POST /api/viajes/{id}/actividades si el usuario la elige.
/// </summary>
public sealed record ActividadPropuestaResponse(
    string Titulo,
    string? Descripcion,
    DateOnly Fecha,
    TimeOnly? HoraInicio,
    string? Lugar,
    decimal? CostoEstimado,
    decimal? Latitud,
    decimal? Longitud);

public sealed record DiaPropuestoResponse(DateOnly Fecha, IReadOnlyList<ActividadPropuestaResponse> Actividades);

/// <summary>Propuesta de itinerario. No se guarda nada: el usuario elige qué agregar.</summary>
public sealed record PropuestaItinerarioResponse(
    string Resumen,
    DateOnly Desde,
    DateOnly Hasta,
    IReadOnlyList<DiaPropuestoResponse> Dias,
    int UsosRestantes);

/// <summary>Usos de la IA que le quedan hoy al usuario. Disponible = false si el servidor no tiene clave.</summary>
public sealed record UsosIAResponse(bool Disponible, int LimiteDiario, int RestantesItinerario, int RestantesAsistente);

/// <summary>Respuesta del asistente (RF-24). Solo la ve quien preguntó; no se guarda.</summary>
public sealed record RespuestaAsistenteResponse(string Pregunta, string Respuesta, int UsosRestantes);
