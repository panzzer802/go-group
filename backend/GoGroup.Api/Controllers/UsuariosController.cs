using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

[ApiController]
[Route("api/usuarios")]
[Authorize]
[Produces("application/json")]
public sealed class UsuariosController(IUsuarioService usuarios) : ControllerBase
{
    /// <summary>Consultar mi perfil.</summary>
    [HttpGet("me")]
    [ProducesResponseType<ApiResponse<UsuarioResponse>>(StatusCodes.Status200OK)]
    public async Task<IActionResult> ObtenerMiPerfil(CancellationToken ct) =>
        Ok(ApiResponse.Ok(await usuarios.ObtenerPerfilAsync(User.ObtenerUsuarioId(), ct)));

    /// <summary>Editar mi perfil: nombre, foto o avatar de animal.</summary>
    [HttpPut("me")]
    [ProducesResponseType<ApiResponse<UsuarioResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ActualizarMiPerfil(ActualizarPerfilRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await usuarios.ActualizarPerfilAsync(User.ObtenerUsuarioId(), req, ct)));
}
