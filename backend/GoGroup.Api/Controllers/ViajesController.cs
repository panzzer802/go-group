using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace GoGroup.Api.Controllers;

/// <summary>Viajes e integrantes. Las reglas (integrante, organizador, máximo 8…) viven en ViajeService.</summary>
[ApiController]
[Route("api/viajes")]
[Authorize]
[Produces("application/json")]
public sealed class ViajesController(IViajeService viajes) : ControllerBase
{
    /// <summary>Listar mis viajes.</summary>
    [HttpGet]
    [ProducesResponseType<ApiResponse<IReadOnlyList<ViajeResumenResponse>>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> Listar(CancellationToken ct) =>
        Ok(ApiResponse.Ok(await viajes.ListarMisViajesAsync(User.ObtenerUsuarioId(), ct)));

    /// <summary>Crear un viaje individual o grupal (el creador queda como organizador).</summary>
    [HttpPost]
    [ProducesResponseType<ApiResponse<ViajeDetalleResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Crear(CrearViajeRequest req, CancellationToken ct)
    {
        var viaje = await viajes.CrearAsync(User.ObtenerUsuarioId(), req, ct);
        return CreatedAtAction(nameof(Obtener), new { id = viaje.Id }, ApiResponse.Ok(viaje));
    }

    /// <summary>Consultar el detalle de un viaje (solo integrantes).</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType<ApiResponse<ViajeDetalleResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obtener(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await viajes.ObtenerAsync(id, User.ObtenerUsuarioId(), ct)));

    /// <summary>Editar un viaje (solo el organizador).</summary>
    [HttpPut("{id:int}")]
    [ProducesResponseType<ApiResponse<ViajeDetalleResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Editar(int id, EditarViajeRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await viajes.EditarAsync(id, User.ObtenerUsuarioId(), req, ct)));

    /// <summary>Eliminar un viaje con toda su información (solo el organizador).</summary>
    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Eliminar(int id, CancellationToken ct)
    {
        await viajes.EliminarAsync(id, User.ObtenerUsuarioId(), ct);
        return NoContent();
    }

    /// <summary>Unirse a un viaje grupal con su código de invitación.</summary>
    [HttpPost("unirse")]
    [EnableRateLimiting(LimitesPeticiones.Unirse)]
    [ProducesResponseType<ApiResponse<ViajeResumenResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Unirse(UnirseViajeRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await viajes.UnirseAsync(User.ObtenerUsuarioId(), req.Codigo, ct)));

    /// <summary>Listar los integrantes de un viaje.</summary>
    [HttpGet("{id:int}/miembros")]
    [ProducesResponseType<ApiResponse<IReadOnlyList<MiembroResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Miembros(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await viajes.ListarMiembrosAsync(id, User.ObtenerUsuarioId(), ct)));

    /// <summary>RF-06: el organizador pasa su rol a otro integrante y queda como participante.</summary>
    [HttpPut("{id:int}/organizador")]
    [ProducesResponseType<ApiResponse<ViajeDetalleResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> TransferirOrganizador(int id, TransferirOrganizadorRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await viajes.TransferirOrganizadorAsync(id, req.UsuarioId!.Value, User.ObtenerUsuarioId(), ct)));

    /// <summary>Quitar a un integrante (organizador) o salir del viaje (usuarioId = el mío).</summary>
    [HttpDelete("{id:int}/miembros/{usuarioId:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> QuitarMiembro(int id, int usuarioId, CancellationToken ct)
    {
        await viajes.QuitarMiembroAsync(id, usuarioId, User.ObtenerUsuarioId(), ct);
        return NoContent();
    }
}
