using GoGroup.Api.Common;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Security;
using GoGroup.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GoGroup.Api.Controllers;

/// <summary>Gastos (RF-09), balance y pagos entre integrantes (RF-10). Las reglas viven en GastoService y BalanceService.</summary>
[ApiController]
[Route("api")]
[Authorize]
[Produces("application/json")]
public sealed class GastosController(IGastoService gastos, IBalanceService balance) : ControllerBase
{
    /// <summary>Listar los gastos del viaje (del más reciente al más antiguo).</summary>
    [HttpGet("viajes/{id:int}/gastos")]
    [ProducesResponseType<ApiResponse<IReadOnlyList<GastoResponse>>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Listar(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await gastos.ListarAsync(id, User.ObtenerUsuarioId(), ct)));

    /// <summary>Registrar un gasto y dividirlo entre los participantes elegidos.</summary>
    [HttpPost("viajes/{id:int}/gastos")]
    [ProducesResponseType<ApiResponse<GastoResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Crear(int id, GastoRequest req, CancellationToken ct)
    {
        var gasto = await gastos.CrearAsync(id, User.ObtenerUsuarioId(), req, ct);
        return CreatedAtAction(nameof(Obtener), new { id = gasto.Id }, ApiResponse.Ok(gasto));
    }

    /// <summary>Consultar un gasto con su reparto.</summary>
    [HttpGet("gastos/{id:int}")]
    [ProducesResponseType<ApiResponse<GastoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Obtener(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await gastos.ObtenerAsync(id, User.ObtenerUsuarioId(), ct)));

    /// <summary>Editar un gasto (solo quien pagó o el organizador).</summary>
    [HttpPut("gastos/{id:int}")]
    [ProducesResponseType<ApiResponse<GastoResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Editar(int id, GastoRequest req, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await gastos.EditarAsync(id, User.ObtenerUsuarioId(), req, ct)));

    /// <summary>Eliminar un gasto (solo quien pagó o el organizador).</summary>
    [HttpDelete("gastos/{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Eliminar(int id, CancellationToken ct)
    {
        await gastos.EliminarAsync(id, User.ObtenerUsuarioId(), ct);
        return NoContent();
    }

    /// <summary>Total gastado, saldo de cada integrante y transferencias mínimas para quedar a mano.</summary>
    [HttpGet("viajes/{id:int}/balance")]
    [ProducesResponseType<ApiResponse<BalanceResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Balance(int id, CancellationToken ct) =>
        Ok(ApiResponse.Ok(await balance.ObtenerAsync(id, User.ObtenerUsuarioId(), ct)));

    /// <summary>Registrar un pago entre integrantes ("Marcar como pagado").</summary>
    [HttpPost("viajes/{id:int}/liquidaciones")]
    [ProducesResponseType<ApiResponse<LiquidacionResponse>>(StatusCodes.Status201Created)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiResponse<object>>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> RegistrarPago(int id, LiquidacionRequest req, CancellationToken ct)
    {
        var pago = await balance.RegistrarPagoAsync(id, User.ObtenerUsuarioId(), req, ct);
        return StatusCode(StatusCodes.Status201Created, ApiResponse.Ok(pago));
    }
}
