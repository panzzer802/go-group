namespace GoGroup.Api.DTOs.Responses;

public sealed record ArticuloEquipajeResponse(
    int Id,
    int ViajeId,
    string Nombre,
    int? AsignadoAId,
    string? AsignadoANombre,
    bool Empacado,
    int CreadoPorId,
    string CreadoPorNombre);
