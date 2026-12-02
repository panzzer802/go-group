using GoGroup.Api.Models.Entities;

namespace GoGroup.Api.Repositories.Interfaces;

/// <summary>Acceso a datos de Actividades y Notas (RF-07 y RF-08).</summary>
public interface IItinerarioRepository
{
    Task<IReadOnlyList<Actividad>> ListarActividadesAsync(int viajeId, DateOnly? fecha, CancellationToken ct = default);
    Task<Actividad?> ObtenerActividadAsync(int id, CancellationToken ct = default);
    Task AgregarActividadAsync(Actividad actividad, CancellationToken ct = default);
    Task EliminarActividadAsync(Actividad actividad, CancellationToken ct = default);

    Task<IReadOnlyList<Nota>> ListarNotasAsync(int viajeId, int? actividadId, DateOnly? fecha, CancellationToken ct = default);
    Task<Nota?> ObtenerNotaAsync(int id, CancellationToken ct = default);
    Task AgregarNotaAsync(Nota nota, CancellationToken ct = default);
    Task EliminarNotaAsync(Nota nota, CancellationToken ct = default);

    Task GuardarCambiosAsync(CancellationToken ct = default);
}
