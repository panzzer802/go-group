using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>Itinerario (RF-07) y notas (RF-08). Las reglas viven en ItinerarioService.</summary>
[ApiController]
[Route("api")]
[Authorize]
[Produces("application/json")]
public sealed class ItinerarioController(IItinerarioService itinerario) : ControllerBase
{
    /// <summary>Listar las actividades del viaje (opcional: solo las de un día).</summary>
    [HttpGet("viajes/{id:int}/actividades")]
    [ProducesResponseType<ApiResponse<IReadOnlyList<ActividadResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ListarActividades(int id, [FromQuery] DateOnly? fecha, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await itinerario.ListarActividadesAsync(id, User.ObtenerUsuarioId(), fecha, ct)));

    /// <summary>Crear una actividad (la fecha debe estar dentro del viaje).</summary>
    [HttpPost("viajes/{id:int}/actividades")]
    [ProducesResponseType<ApiResponse<ActividadResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CrearActividad(int id, ActividadRequest req, CancellationToken ct)
    {
        var actividad = await itinerario.CrearActividadAsync(id, User.ObtenerUsuarioId(), req, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(actividad));
    }

    /// <summary>Editar una actividad (solo quien la creó o el organizador).</summary>
    [HttpPut("actividades/{id:int}")]
    [ProducesResponseType<ApiResponse<ActividadResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> EditarActividad(int id, ActividadRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await itinerario.EditarActividadAsync(id, User.ObtenerUsuarioId(), req, ct)));

    /// <summary>Eliminar una actividad y sus notas (solo quien la creó o el organizador).</summary>
    [HttpDelete("actividades/{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> EliminarActividad(int id, CancellationToken ct)
    {
        await itinerario.EliminarActividadAsync(id, User.ObtenerUsuarioId(), ct);
        return NoContent();
    }

    /// <summary>Listar notas del viaje (opcional: de una actividad o de un día).</summary>
    [HttpGet("viajes/{id:int}/notas")]
    [ProducesResponseType<ApiResponse<IReadOnlyList<NotaResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ListarNotas(int id, [FromQuery] int? actividadId, [FromQuery] DateOnly? fecha, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await itinerario.ListarNotasAsync(id, User.ObtenerUsuarioId(), actividadId, fecha, ct)));

    /// <summary>Crear una nota ligada a una actividad o a un día.</summary>
    [HttpPost("viajes/{id:int}/notas")]
    [ProducesResponseType<ApiResponse<NotaResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CrearNota(int id, NotaRequest req, CancellationToken ct)
    {
        var nota = await itinerario.CrearNotaAsync(id, User.ObtenerUsuarioId(), req, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(nota));
    }

    /// <summary>Eliminar una nota (solo quien la escribió o el organizador).</summary>
    [HttpDelete("notas/{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> EliminarNota(int id, CancellationToken ct)
    {
        await itinerario.EliminarNotaAsync(id, User.ObtenerUsuarioId(), ct);
        return NoContent();
    }
}
