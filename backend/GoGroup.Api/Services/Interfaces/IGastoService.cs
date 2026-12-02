using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;

namespace GoGroup.Api.Services.Interfaces;

/// <summary>Reglas de negocio de los gastos compartidos (RF-09).</summary>
public interface IGastoService
{
    Task<IReadOnlyList<GastoResponse>> ListarAsync(int viajeId, int usuarioId, CancellationToken ct = default);
    Task<GastoResponse> ObtenerAsync(int gastoId, int usuarioId, CancellationToken ct = default);
    Task<GastoResponse> CrearAsync(int viajeId, int usuarioId, GastoRequest req, CancellationToken ct = default);
    Task<GastoResponse> EditarAsync(int gastoId, int usuarioId, GastoRequest req, CancellationToken ct = default);
    Task EliminarAsync(int gastoId, int usuarioId, CancellationToken ct = default);
}

/// <summary>Balance del viaje y pagos entre integrantes (RF-10).</summary>
public interface IBalanceService
{
    Task<BalanceResponse> ObtenerAsync(int viajeId, int usuarioId, CancellationToken ct = default);
    Task<LiquidacionResponse> RegistrarPagoAsync(int viajeId, int usuarioId, LiquidacionRequest req, CancellationToken ct = default);
}
