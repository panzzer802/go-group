namespace GoGroup.Api.DTOs.Responses;

public sealed record ActividadResponse(
    int Id,
    int ViajeId,
    string Titulo,
    string? Descripcion,
    DateOnly Fecha,
    TimeOnly? HoraInicio,
    string? Lugar,
    decimal? CostoEstimado,
    int CreadoPorId,
    string CreadoPorNombre,
    int TotalNotas,
    decimal? Latitud,
    decimal? Longitud);

public sealed record NotaResponse(
    int Id,
    int ViajeId,
    int? ActividadId,
    DateOnly? Fecha,
    int UsuarioId,
    string UsuarioNombre,
    string Contenido,
    DateTime FechaCreacion);
