using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>Votaciones del viaje (RF-12). Las reglas viven en VotacionService.</summary>
[ApiController]
[Route("api")]
[Authorize]
[Produces("application/json")]
public sealed class VotacionesController(IVotacionService votaciones) : ControllerBase
{
    /// <summary>Listar las votaciones del viaje con sus resultados (abiertas primero).</summary>
    [HttpGet("viajes/{id:int}/votaciones")]
    [ProducesResponseType<ApiResponse<IReadOnlyList<VotacionResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Listar(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await votaciones.ListarAsync(id, User.ObtenerUsuarioId(), ct)));

    /// <summary>Crear una votación con 2 a 8 opciones (solo el organizador).</summary>
    [HttpPost("viajes/{id:int}/votaciones")]
    [ProducesResponseType<ApiResponse<VotacionResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Crear(int id, CrearVotacionRequest req, CancellationToken ct)
    {
        var votacion = await votaciones.CrearAsync(id, User.ObtenerUsuarioId(), req, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(votacion));
    }

    /// <summary>Votar por una opción (una sola vez por persona).</summary>
    [HttpPost("votaciones/{id:int}/votos")]
    [ProducesResponseType<ApiResponse<VotacionResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Votar(int id, VotarRequest req, CancellationToken ct)
    {
        var votacion = await votaciones.VotarAsync(id, User.ObtenerUsuarioId(), req, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(votacion));
    }

    /// <summary>Cerrar la votación (solo el organizador).</summary>
    [HttpPatch("votaciones/{id:int}/cerrar")]
    [ProducesResponseType<ApiResponse<VotacionResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Cerrar(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await votaciones.CerrarAsync(id, User.ObtenerUsuarioId(), ct)));
}
