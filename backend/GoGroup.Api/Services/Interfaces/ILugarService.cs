using GoGroup.Api.DTOs.Responses;

namespace GoGroup.Api.Services.Interfaces;

/// <summary>Buscar lugares por nombre para ubicar actividades en el mapa (RF-18).</summary>
public interface ILugarService
{
    Task<IReadOnlyList<LugarResponse>> BuscarAsync(string? texto, string? cerca, CancellationToken ct = default);
}
