using GoGroup.Api.DTOs.Responses;

namespace GoGroup.Api.Services.Interfaces;

/// <summary>Buscar lugares por nombre para ubicar actividades en el mapa (RF-18).</summary>
public interface ILugarService
{
    Task<IReadOnlyList<LugarResponse>> BuscarAsync(string? texto, string? cerca, CancellationToken ct = default);

    /// <summary>
    /// RF-23: el primer resultado para "lugar, destino", o null si no hay o si Nominatim falla.
    /// Nunca lanza excepción (salvo cancelación): la ubicación es un extra.
    /// </summary>
    Task<LugarResponse?> UbicarAsync(string lugar, string destino, CancellationToken ct = default);
}
