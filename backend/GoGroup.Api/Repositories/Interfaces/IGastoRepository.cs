using GoGroup.Api.Models.Entities;

namespace GoGroup.Api.Repositories.Interfaces;

/// <summary>Acceso a datos de Gastos, GastoParticipantes y Liquidaciones (RF-09 y RF-10).</summary>
public interface IGastoRepository
{
    /// <summary>Gastos del viaje con quien pagó y sus participantes, del más reciente al más antiguo.</summary>
    Task<IReadOnlyList<Gasto>> ListarAsync(int viajeId, CancellationToken ct = default);
    Task<Gasto?> ObtenerAsync(int id, CancellationToken ct = default);
    /// <summary>Inserta el gasto y sus participantes en una sola transacción (SaveChanges).</summary>
    Task AgregarAsync(Gasto gasto, CancellationToken ct = default);
    Task EliminarAsync(Gasto gasto, CancellationToken ct = default);

    Task<IReadOnlyList<Liquidacion>> ListarLiquidacionesAsync(int viajeId, CancellationToken ct = default);
    Task AgregarLiquidacionAsync(Liquidacion liquidacion, CancellationToken ct = default);

    Task GuardarCambiosAsync(CancellationToken ct = default);
}
