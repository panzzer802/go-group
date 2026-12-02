using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>Panel de administración (RF-15): usuarios y catálogo completo. Solo rol Admin (403 para los demás).</summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = nameof(RolGlobal.Admin))]
[Produces("application/json")]
public sealed class AdminController(IAdminService admin) : ControllerBase
{
    /// <summary>Buscar usuarios por nombre o correo (los 200 más recientes).</summary>
    [HttpGet("usuarios")]
    [ProducesResponseType<ApiResponse<IReadOnlyList<UsuarioAdminResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Usuarios([FromQuery] string? buscar, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await admin.BuscarUsuariosAsync(buscar, ct)));

    /// <summary>Activar o desactivar una cuenta. Una cuenta desactivada no puede iniciar sesión y su token deja de servir.</summary>
    [HttpPatch("usuarios/{id:int}/estado")]
    [ProducesResponseType<ApiResponse<UsuarioAdminResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CambiarEstado(int id, CambiarEstadoUsuarioRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await admin.CambiarEstadoAsync(User.ObtenerUsuarioId(), id, req.Activo!.Value, ct)));

    /// <summary>Todas las plantillas del catálogo, activas e inactivas.</summary>
    [HttpGet("catalogo")]
    [ProducesResponseType<ApiResponse<IReadOnlyList<PlantillaDetalleResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Catalogo(CancellationToken ct) =>
        Ok(ApiResponse.Ok(await admin.ListarPlantillasAsync(ct)));
}
