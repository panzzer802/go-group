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

[ApiController]
[Route("api/usuarios")]
[Authorize]
[Produces("application/json")]
public sealed class UsuariosController(IUsuarioService usuarios, IPushService push) : ControllerBase
{
    /// <summary>Registrar este dispositivo para recibir notificaciones (RF-19). Se llama al iniciar sesión.</summary>
    [HttpPut("me/push-token")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> RegistrarPushToken(PushTokenRequest req, CancellationToken ct)
    {
        await push.RegistrarAsync(User.ObtenerUsuarioId(), req.Token, ct);
        return NoContent();
    }

    /// <summary>Dejar de recibir notificaciones en este dispositivo (al cerrar sesión).</summary>
    [HttpDelete("me/push-token")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> QuitarPushToken([FromQuery] string? token, CancellationToken ct)
    {
        await push.QuitarAsync(User.ObtenerUsuarioId(), token, ct);
        return NoContent();
    }

    /// <summary>Consultar mi perfil.</summary>
    [HttpGet("me")]
    [ProducesResponseType<ApiResponse<UsuarioResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> ObtenerMiPerfil(CancellationToken ct) =>
        Ok(ApiResponse.Ok(await usuarios.ObtenerPerfilAsync(User.ObtenerUsuarioId(), ct)));

    /// <summary>RF-03: subir mi foto de perfil (multipart/form-data, campo "foto": JPG o PNG de hasta 5 MB).</summary>
    [HttpPut("me/foto")]
    [EnableRateLimiting(LimitesPeticiones.Subidas)]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(AportacionService.TamanoMaximo + 512 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = AportacionService.TamanoMaximo + 512 * 1024)]
    [ProducesResponseType<ApiResponse<UsuarioResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SubirFoto(IFormFile? foto, CancellationToken ct)
    {
        await using var flujo = foto?.OpenReadStream();
        var archivo = flujo is null ? null : new ArchivoSubido(flujo, foto!.Length);
        return Ok(ApiResponse.Ok(await usuarios.SubirFotoAsync(User.ObtenerUsuarioId(), archivo, ct)));
    }

    /// <summary>Quitar mi foto: se vuelve a ver el avatar de animal.</summary>
    [HttpDelete("me/foto")]
    [ProducesResponseType<ApiResponse<UsuarioResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> QuitarFoto(CancellationToken ct) =>
        Ok(ApiResponse.Ok(await usuarios.QuitarFotoAsync(User.ObtenerUsuarioId(), ct)));

    /// <summary>Imagen de una foto de perfil subida (solo con sesión; no hay URL pública).</summary>
    [HttpGet("fotos/{nombre}")]
    [Produces("image/jpeg", "image/png", "application/json")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Foto(string nombre, CancellationToken ct)
    {
        var archivo = await usuarios.AbrirFotoAsync(nombre, ct);
        if (archivo is null) return NotFound(ApiResponse.Fallo(CodigosError.UsuarioNoEncontrado, "La foto no existe."));
        Response.Headers.CacheControl = "private, max-age=86400"; // el nombre cambia con cada foto nueva
        return File(archivo.Contenido, archivo.ContentType);
    }

    /// <summary>Editar mi perfil: nombre, foto o avatar de animal.</summary>
    [HttpPut("me")]
    [ProducesResponseType<ApiResponse<UsuarioResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ActualizarMiPerfil(ActualizarPerfilRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await usuarios.ActualizarPerfilAsync(User.ObtenerUsuarioId(), req, ct)));
}
