using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>Convertidor de monedas (RF-21). Las reglas de caché viven en MonedaService.</summary>
[ApiController]
[Route("api/monedas")]
[Authorize]
[Produces("application/json")]
public sealed class MonedasController(IMonedaService monedas) : ControllerBase
{
    /// <summary>
    /// Tipos de cambio del día con base en MXN (1 MXN = tasa de cada moneda). Si no hay internet,
    /// regresa el último guardado con desactualizado = true; si nunca se descargó, 503.
    /// </summary>
    [HttpGet("tipos-cambio")]
    [ProducesResponseType<ApiResponse<TiposCambioResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> TiposCambio(CancellationToken ct) =>
        Ok(ApiResponse.Ok(await monedas.ObtenerAsync(ct)));
}
