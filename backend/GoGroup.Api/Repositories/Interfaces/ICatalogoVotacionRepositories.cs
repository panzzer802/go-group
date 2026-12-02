using GoGroup.Api.Models.Entities;

namespace GoGroup.Api.Repositories.Interfaces;

/// <summary>Acceso a PlantillasCatalogo y ActividadesPlantilla (RF-14).</summary>
public interface ICatalogoRepository
{
    /// <summary>Plantillas activas que admiten <paramref name="personas"/> y duran entre <paramref name="diasMin"/> y <paramref name="diasMax"/> días.</summary>
    Task<IReadOnlyList<PlantillaCatalogo>> ListarAsync(int? personas, int? diasMin, int? diasMax, CancellationToken ct = default);
    /// <summary>Plantilla con sus actividades ordenadas por día y hora.</summary>
    Task<PlantillaCatalogo?> ObtenerAsync(int id, CancellationToken ct = default);
}

/// <summary>Acceso a Votaciones, OpcionesVotacion y Votos (RF-12).</summary>
public interface IVotacionRepository
{
    Task<IReadOnlyList<Votacion>> ListarAsync(int viajeId, CancellationToken ct = default);
    Task<Votacion?> ObtenerAsync(int id, CancellationToken ct = default);
    Task AgregarAsync(Votacion votacion, CancellationToken ct = default);
    /// <summary>Guarda el voto. Devuelve false si la BD lo rechaza por el índice único (VotacionId, UsuarioId).</summary>
    Task<bool> AgregarVotoAsync(Voto voto, CancellationToken ct = default);
    Task GuardarCambiosAsync(CancellationToken ct = default);
}
