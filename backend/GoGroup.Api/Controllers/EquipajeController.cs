using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>Lista de equipaje compartida (RF-22). Las reglas viven en EquipajeService.</summary>
[ApiController]
[Route("api")]
[Authorize]
[Produces("application/json")]
public sealed class EquipajeController(IEquipajeService equipaje) : ControllerBase
{
    /// <summary>Listar la lista de equipaje del viaje.</summary>
    [HttpGet("viajes/{id:int}/equipaje")]
    [ProducesResponseType<ApiResponse<IReadOnlyList<ArticuloEquipajeResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Listar(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await equipaje.ListarAsync(id, User.ObtenerUsuarioId(), ct)));

    /// <summary>Agregar un artículo (opcional: asignado a un integrante).</summary>
    [HttpPost("viajes/{id:int}/equipaje")]
    [ProducesResponseType<ApiResponse<ArticuloEquipajeResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Crear(int id, ArticuloEquipajeRequest req, CancellationToken ct)
    {
        var articulo = await equipaje.CrearAsync(id, User.ObtenerUsuarioId(), req, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(articulo));
    }

    /// <summary>Editar, asignar o marcar como empacado (cualquier integrante).</summary>
    [HttpPut("equipaje/{id:int}")]
    [ProducesResponseType<ApiResponse<ArticuloEquipajeResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Editar(int id, ArticuloEquipajeRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await equipaje.EditarAsync(id, User.ObtenerUsuarioId(), req, ct)));

    /// <summary>Eliminar un artículo (solo quien lo agregó o el organizador).</summary>
    [HttpDelete("equipaje/{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Eliminar(int id, CancellationToken ct)
    {
        await equipaje.EliminarAsync(id, User.ObtenerUsuarioId(), ct);
        return NoContent();
    }
}
