using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>Catálogo de viajes recomendados (RF-14). Crear, editar y eliminar plantillas: solo el administrador (RF-15).</summary>
[ApiController]
[Route("api/catalogo")]
[Authorize]
[Produces("application/json")]
public sealed class CatalogoController(ICatalogoService catalogo, IAdminService admin) : ControllerBase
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

    /// <summary>Crear una plantilla con sus actividades (solo Admin).</summary>
    [HttpPost]
    [Authorize(Roles = nameof(RolGlobal.Admin))]
    [ProducesResponseType<ApiResponse<PlantillaDetalleResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Crear(PlantillaRequest req, CancellationToken ct)
    {
        var plantilla = await admin.CrearPlantillaAsync(req, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(plantilla));
    }

    /// <summary>Editar una plantilla; las actividades se reemplazan completas (solo Admin).</summary>
    [HttpPut("{id:int}")]
    [Authorize(Roles = nameof(RolGlobal.Admin))]
    [ProducesResponseType<ApiResponse<PlantillaDetalleResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Editar(int id, PlantillaRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await admin.EditarPlantillaAsync(id, req, ct)));

    /// <summary>Eliminar una plantilla; los viajes creados con ella se conservan (solo Admin).</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = nameof(RolGlobal.Admin))]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Eliminar(int id, CancellationToken ct)
    {
        await admin.EliminarPlantillaAsync(id, ct);
        return NoContent();
    }
}
