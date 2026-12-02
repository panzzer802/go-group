using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>Catálogo de viajes recomendados (RF-14). El CRUD de plantillas es del administrador (RF-15).</summary>
[ApiController]
[Route("api/catalogo")]
[Authorize]
[Produces("application/json")]
public sealed class CatalogoController(ICatalogoService catalogo) : ControllerBase
{
    /// <summary>Listar plantillas activas. Filtros: personas (1 a 8) y rango de días.</summary>
    [HttpGet]
    [ProducesResponseType<ApiResponse<IReadOnlyList<PlantillaResumenResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Listar([FromQuery] int? personas, [FromQuery] int? diasMin, [FromQuery] int? diasMax, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await catalogo.ListarAsync(personas, diasMin, diasMax, ct)));

    /// <summary>Detalle de una plantilla con sus actividades por día.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType<ApiResponse<PlantillaDetalleResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obtener(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await catalogo.ObtenerAsync(id, ct)));

    /// <summary>Crear un viaje propio a partir de la plantilla (fechas, presupuesto y actividades).</summary>
    [HttpPost("{id:int}/usar")]
    [ProducesResponseType<ApiResponse<ViajeDetalleResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Usar(int id, UsarPlantillaRequest req, CancellationToken ct)
    {
        var viaje = await catalogo.UsarAsync(id, User.ObtenerUsuarioId(), req, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(viaje));
    }
}
