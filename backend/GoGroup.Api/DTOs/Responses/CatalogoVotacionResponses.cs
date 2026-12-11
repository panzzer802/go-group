using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs.Responses;

public sealed record PlantillaResumenResponse(
    int Id,
    string Titulo,
    string Destino,
    int DuracionDias,
    int PersonasMin,
    int PersonasMax,
    decimal CostoEstimadoPorPersona,
    string? ImagenUrl,
    int TotalActividades,
    ClimaViaje? Clima,
    CategoriaDestino? Categoria);

public sealed record ActividadPlantillaResponse(int Id, int Dia, TimeOnly? Hora, string Titulo, decimal? CostoEstimado);

public sealed record PlantillaDetalleResponse(
    int Id,
    string Titulo,
    string Destino,
    int DuracionDias,
    int PersonasMin,
    int PersonasMax,
    decimal CostoEstimadoPorPersona,
    string? Descripcion,
    string? ImagenUrl,
    bool Activa,
    IReadOnlyList<ActividadPlantillaResponse> Actividades,
    ClimaViaje? Clima,
    CategoriaDestino? Categoria);

public sealed record OpcionVotacionResponse(int Id, string Texto, int Votos);

public sealed record VotacionResponse(
    int Id,
    int ViajeId,
    string Pregunta,
    bool Abierta,
    DateTime? FechaCierre,
    int CreadaPorId,
    string CreadaPorNombre,
    int TotalVotos,
    int TotalIntegrantes,
    // Opción que eligió quien consulta (null si aún no vota).
    int? MiVotoOpcionId,
    IReadOnlyList<OpcionVotacionResponse> Opciones);
