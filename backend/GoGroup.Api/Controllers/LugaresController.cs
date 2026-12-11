using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace GoGroup.Api.Controllers;

/// <summary>Buscador de lugares para el mapa del itinerario (RF-18). Las reglas viven en LugarService.</summary>
[ApiController]
[Route("api/lugares")]
[Authorize]
[Produces("application/json")]
public sealed class LugaresController(ILugarService lugares) : ControllerBase
{
    /// <summary>
    /// Buscar un lugar por nombre (hasta 5 resultados). "cerca" (opcional) es el destino del viaje:
    /// se busca primero ahí. Sin conexión con el buscador responde 503.
    /// </summary>
    [HttpGet("buscar")]
    [EnableRateLimiting(LimitesPeticiones.Lugares)]
    [ProducesResponseType<ApiResponse<IReadOnlyList<LugarResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Buscar([FromQuery] string? q, [FromQuery] string? cerca, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await lugares.BuscarAsync(q, cerca, ct)));
}
