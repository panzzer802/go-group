using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;

namespace GoGroup.Api.Services.Interfaces;

/// <summary>Reglas de negocio de la lista de equipaje compartida (RF-22).</summary>
public interface IEquipajeService
{
    Task<IReadOnlyList<ArticuloEquipajeResponse>> ListarAsync(int viajeId, int usuarioId, CancellationToken ct = default);
    Task<ArticuloEquipajeResponse> CrearAsync(int viajeId, int usuarioId, ArticuloEquipajeRequest req, CancellationToken ct = default);
    Task<ArticuloEquipajeResponse> EditarAsync(int articuloId, int usuarioId, ArticuloEquipajeRequest req, CancellationToken ct = default);
    Task EliminarAsync(int articuloId, int usuarioId, CancellationToken ct = default);
}
