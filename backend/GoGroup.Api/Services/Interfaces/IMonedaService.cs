using GoGroup.Api.DTOs.Responses;

namespace GoGroup.Api.Services.Interfaces;

/// <summary>Tipos de cambio del día para el convertidor de monedas (RF-21).</summary>
public interface IMonedaService
{
    Task<TiposCambioResponse> ObtenerAsync(CancellationToken ct = default);
}
