using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace GoGroup.Api.Controllers;

/// <summary>Formulario multipart para registrar una aportación: monto y foto del comprobante.</summary>
public sealed class RegistrarAportacionForm
{
    /// <summary>Monto en pesos con punto decimal (por ejemplo 1500.50).</summary>
    public decimal? Monto { get; set; }
    /// <summary>Imagen JPG o PNG de hasta 5 MB.</summary>
    public IFormFile? Comprobante { get; set; }
}

/// <summary>La vaca (RF-11). Las reglas viven en AportacionService.</summary>
[ApiController]
[Route("api")]
[Authorize]
[Produces("application/json")]
public sealed class AportacionesController(IAportacionService vaca) : ControllerBase
{
    /// <summary>Progreso de la vaca, montos y aportaciones del viaje.</summary>
    [HttpGet("viajes/{id:int}/aportaciones")]
    [ProducesResponseType<ApiResponse<VacaDetalleResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Listar(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await vaca.ObtenerVacaAsync(id, User.ObtenerUsuarioId(), ct)));

    /// <summary>Registrar mi aportación con su comprobante (multipart/form-data).</summary>
    [HttpPost("viajes/{id:int}/aportaciones")]
    [EnableRateLimiting(LimitesPeticiones.Subidas)]
    [Consumes("multipart/form-data")]
    // 5 MB de imagen + el resto del formulario.
    [RequestSizeLimit(AportacionService.TamanoMaximo + 512 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = AportacionService.TamanoMaximo + 512 * 1024)]
    [ProducesResponseType<ApiResponse<AportacionResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Registrar(int id, [FromForm] RegistrarAportacionForm form, CancellationToken ct)
    {
        await using var flujo = form.Comprobante?.OpenReadStream();
        var archivo = flujo is null ? null : new ArchivoSubido(flujo, form.Comprobante!.Length);
        var aportacion = await vaca.RegistrarAsync(id, User.ObtenerUsuarioId(), form.Monto, archivo, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(aportacion));
    }

    /// <summary>Confirmar una aportación (solo el organizador).</summary>
    [HttpPatch("aportaciones/{id:int}/confirmar")]
    [ProducesResponseType<ApiResponse<AportacionResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Confirmar(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await vaca.ConfirmarAsync(id, User.ObtenerUsuarioId(), ct)));

    /// <summary>Eliminar mi aportación mientras siga pendiente (también se borra su comprobante).</summary>
    [HttpDelete("aportaciones/{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Eliminar(int id, CancellationToken ct)
    {
        await vaca.EliminarAsync(id, User.ObtenerUsuarioId(), ct);
        return NoContent();
    }

    /// <summary>Imagen del comprobante (solo integrantes del viaje). No hay URL pública.</summary>
    [HttpGet("aportaciones/{id:int}/comprobante")]
    [Produces("image/jpeg", "image/png", "application/json")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Comprobante(int id, CancellationToken ct)
    {
        var archivo = await vaca.AbrirComprobanteAsync(id, User.ObtenerUsuarioId(), ct);
        Response.Headers.CacheControl = "private, max-age=3600"; // nunca en cachés compartidas
        return File(archivo.Contenido, archivo.ContentType);
    }
}
