using GoGroup.Api.Models.Entities;

namespace GoGroup.Api.Repositories.Interfaces;

/// <summary>Acceso a datos de la lista de equipaje (RF-22).</summary>
public interface IEquipajeRepository
{
    Task<IReadOnlyList<ArticuloEquipaje>> ListarAsync(int viajeId, CancellationToken ct = default);
    Task<int> ContarAsync(int viajeId, CancellationToken ct = default);
    Task<ArticuloEquipaje?> ObtenerAsync(int id, CancellationToken ct = default);
    Task AgregarAsync(ArticuloEquipaje articulo, CancellationToken ct = default);
    Task EliminarAsync(ArticuloEquipaje articulo, CancellationToken ct = default);
    Task GuardarCambiosAsync(CancellationToken ct = default);
}
