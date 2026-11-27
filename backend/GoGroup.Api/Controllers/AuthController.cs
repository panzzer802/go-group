using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>
/// Registro e inicio de sesión. Los Controllers NO tienen reglas de negocio:
/// reciben la petición (ya validada en formato por [ApiController]), llaman al Service
/// y devuelven la respuesta HTTP.
/// </summary>
[ApiController]
[Route("api/auth")]
[AllowAnonymous]
[Produces("application/json")]
public sealed class AuthController(IAuthService auth) : ControllerBase
{
    /// <summary>Registrar usuario con nombre, correo y contraseña.</summary>
    [HttpPost("registro")]
    [ProducesResponseType<ApiResponse<AuthResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Registro(RegistroRequest req, CancellationToken ct)
    {
        var respuesta = await auth.RegistrarAsync(req, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(respuesta));
    }

    /// <summary>Iniciar sesión con correo y contraseña. Devuelve un JWT con vigencia de 24 h.</summary>
    [HttpPost("login")]
    [ProducesResponseType<ApiResponse<AuthResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Login(LoginRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await auth.IniciarSesionAsync(req, ct)));

    /// <summary>Iniciar sesión con Google: recibe el id_token, lo valida y emite nuestro JWT.</summary>
    [HttpPost("google")]
    [ProducesResponseType<ApiResponse<AuthResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Google(GoogleLoginRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await auth.IniciarSesionConGoogleAsync(req.IdToken, ct)));
}
