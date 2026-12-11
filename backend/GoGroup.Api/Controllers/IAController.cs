using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>
/// Funciones con IA (RF-23 y RF-24). La IA se llama desde aquí, con la clave guardada en el servidor.
/// Límite de usos por usuario y por día; la demo de solo lectura no puede usarlas (403).
/// </summary>
[ApiController]
[Route("api")]
[Authorize]
[Produces("application/json")]
public sealed class IAController(IUsosIAService usos, IItinerarioIAService itinerarioIA, IAsistenteIAService asistente) : ControllerBase
{
    /// <summary>Cuántos usos de la IA le quedan hoy al usuario y si el servidor tiene la IA configurada.</summary>
    [HttpGet("ia/usos")]
    [ProducesResponseType<ApiResponse<UsosIAResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Usos(CancellationToken ct) =>
        Ok(ApiResponse.Ok(await usos.ConsultarAsync(User.ObtenerUsuarioId(), ct)));

    /// <summary>Proponer un itinerario con IA (RF-23). No guarda nada: el usuario elige qué agregar.</summary>
    [HttpPost("viajes/{id:int}/ia/itinerario")]
    [ProducesResponseType<ApiResponse<PropuestaItinerarioResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Itinerario(int id, ItinerarioIARequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await itinerarioIA.ProponerAsync(id, User.ObtenerUsuarioId(), req, ct)));

    /// <summary>Preguntar al asistente del viaje (RF-24): responde con el itinerario, los gastos y las notas.</summary>
    [HttpPost("viajes/{id:int}/ia/asistente")]
    [ProducesResponseType<ApiResponse<RespuestaAsistenteResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Asistente(int id, AsistenteIARequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await asistente.PreguntarAsync(id, User.ObtenerUsuarioId(), req, ct)));
}
