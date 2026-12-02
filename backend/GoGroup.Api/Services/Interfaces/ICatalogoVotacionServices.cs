using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;

namespace GoGroup.Api.Services.Interfaces;

/// <summary>Catálogo de viajes recomendados (RF-14).</summary>
public interface ICatalogoService
{
    Task<IReadOnlyList<PlantillaResumenResponse>> ListarAsync(int? personas, int? diasMin, int? diasMax, CancellationToken ct = default);
    Task<PlantillaDetalleResponse> ObtenerAsync(int id, CancellationToken ct = default);
    Task<ViajeDetalleResponse> UsarAsync(int plantillaId, int usuarioId, UsarPlantillaRequest req, CancellationToken ct = default);
}

/// <summary>Votaciones del viaje (RF-12).</summary>
public interface IVotacionService
{
    Task<IReadOnlyList<VotacionResponse>> ListarAsync(int viajeId, int usuarioId, CancellationToken ct = default);
    Task<VotacionResponse> CrearAsync(int viajeId, int usuarioId, CrearVotacionRequest req, CancellationToken ct = default);
    Task<VotacionResponse> VotarAsync(int votacionId, int usuarioId, VotarRequest req, CancellationToken ct = default);
    Task<VotacionResponse> CerrarAsync(int votacionId, int usuarioId, CancellationToken ct = default);
}
