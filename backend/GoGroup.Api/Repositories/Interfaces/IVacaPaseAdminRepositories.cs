using GoGroup.Api.Models.Entities;

namespace GoGroup.Api.Repositories.Interfaces;

/// <summary>Acceso a Aportaciones (la vaca, RF-11).</summary>
public interface IAportacionRepository
{
    Task<IReadOnlyList<Aportacion>> ListarAsync(int viajeId, CancellationToken ct = default);
    Task<Aportacion?> ObtenerAsync(int id, CancellationToken ct = default);
    Task AgregarAsync(Aportacion aportacion, CancellationToken ct = default);
    Task EliminarAsync(Aportacion aportacion, CancellationToken ct = default);
    Task GuardarCambiosAsync(CancellationToken ct = default);
}

/// <summary>Acceso a PasesLista y ConfirmacionesPase (RF-13).</summary>
public interface IPaseListaRepository
{
    /// <summary>El pase más reciente del viaje con sus confirmaciones (o null).</summary>
    Task<PaseLista?> ObtenerUltimoAsync(int viajeId, CancellationToken ct = default);
    Task<PaseLista?> ObtenerAsync(int id, CancellationToken ct = default);
    Task AgregarAsync(PaseLista pase, CancellationToken ct = default);
    /// <summary>Guarda la confirmación. Devuelve false si ya existía (llave compuesta PaseListaId + UsuarioId).</summary>
    Task<bool> AgregarConfirmacionAsync(ConfirmacionPase confirmacion, CancellationToken ct = default);
}

/// <summary>Consultas del panel de administración (RF-15).</summary>
public interface IAdminRepository
{
    /// <summary>Usuarios que coinciden por nombre o correo, los más recientes primero (máximo <paramref name="maximo"/>).</summary>
    Task<IReadOnlyList<Usuario>> BuscarUsuariosAsync(string? texto, int maximo, CancellationToken ct = default);
    Task<Usuario?> ObtenerUsuarioAsync(int id, CancellationToken ct = default);
    /// <summary>Todas las plantillas (activas e inactivas) con sus actividades.</summary>
    Task<IReadOnlyList<PlantillaCatalogo>> ListarPlantillasAsync(CancellationToken ct = default);
    /// <summary>Plantilla con sus actividades, con seguimiento para editarla.</summary>
    Task<PlantillaCatalogo?> ObtenerPlantillaAsync(int id, CancellationToken ct = default);
    Task AgregarPlantillaAsync(PlantillaCatalogo plantilla, CancellationToken ct = default);
    /// <summary>Elimina la plantilla y sus actividades; los viajes creados con ella conservan sus datos (PlantillaId = NULL).</summary>
    Task EliminarPlantillaAsync(PlantillaCatalogo plantilla, CancellationToken ct = default);
    Task GuardarCambiosAsync(CancellationToken ct = default);
}
