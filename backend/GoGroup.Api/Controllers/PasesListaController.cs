using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>Pase de lista "¿Ya están todos?" (RF-13). Las reglas viven en PaseListaService.</summary>
[ApiController]
[Route("api")]
[Authorize]
[Produces("application/json")]
public sealed class PasesListaController(IPaseListaService pases) : ControllerBase
{
    /// <summary>Lanzar un pase de lista (solo el organizador). Reemplaza al anterior.</summary>
    [HttpPost("viajes/{id:int}/pases-lista")]
    [ProducesResponseType<ApiResponse<PaseListaResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Lanzar(int id, LanzarPaseRequest req, CancellationToken ct)
    {
        var pase = await pases.LanzarAsync(id, User.ObtenerUsuarioId(), req, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(pase));
    }

    /// <summary>El pase vigente del viaje (data = null si no hay uno).</summary>
    [HttpGet("viajes/{id:int}/pases-lista/activo")]
    [ProducesResponseType<ApiResponse<PaseListaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Activo(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await pases.ObtenerActivoAsync(id, User.ObtenerUsuarioId(), ct)));

    /// <summary>Confirmar "Estoy aquí" en el pase vigente.</summary>
    [HttpPost("pases-lista/{id:int}/confirmar")]
    [ProducesResponseType<ApiResponse<PaseListaResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Confirmar(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await pases.ConfirmarAsync(id, User.ObtenerUsuarioId(), ct)));
}
