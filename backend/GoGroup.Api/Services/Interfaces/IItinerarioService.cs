using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;

namespace GoGroup.Api.Services.Interfaces;

/// <summary>Reglas de negocio del itinerario (RF-07) y las notas (RF-08).</summary>
public interface IItinerarioService
{
    Task<IReadOnlyList<ActividadResponse>> ListarActividadesAsync(int viajeId, int usuarioId, DateOnly? fecha, CancellationToken ct = default);
    Task<ActividadResponse> CrearActividadAsync(int viajeId, int usuarioId, ActividadRequest req, CancellationToken ct = default);
    Task<ActividadResponse> EditarActividadAsync(int actividadId, int usuarioId, ActividadRequest req, CancellationToken ct = default);
    Task EliminarActividadAsync(int actividadId, int usuarioId, CancellationToken ct = default);

    Task<IReadOnlyList<NotaResponse>> ListarNotasAsync(int viajeId, int usuarioId, int? actividadId, DateOnly? fecha, CancellationToken ct = default);
    Task<NotaResponse> CrearNotaAsync(int viajeId, int usuarioId, NotaRequest req, CancellationToken ct = default);
    Task EliminarNotaAsync(int notaId, int usuarioId, CancellationToken ct = default);
}
