using GoGroup.Api.Almacenamiento;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;

namespace GoGroup.Api.Services.Interfaces;

/// <summary>La vaca: aportaciones con comprobante y confirmación del organizador (RF-11).</summary>
public interface IAportacionService
{
    Task<VacaDetalleResponse> ObtenerVacaAsync(int viajeId, int usuarioId, CancellationToken ct = default);
    Task<AportacionResponse> RegistrarAsync(int viajeId, int usuarioId, decimal? monto, ArchivoSubido? comprobante, CancellationToken ct = default);
    Task<AportacionResponse> ConfirmarAsync(int aportacionId, int usuarioId, CancellationToken ct = default);
    /// <summary>Quien la registró la elimina (con su comprobante) mientras siga pendiente.</summary>
    Task EliminarAsync(int aportacionId, int usuarioId, CancellationToken ct = default);
    Task<ArchivoLeido> AbrirComprobanteAsync(int aportacionId, int usuarioId, CancellationToken ct = default);
}

/// <summary>Pase de lista "¿Ya están todos?" (RF-13).</summary>
public interface IPaseListaService
{
    Task<PaseListaResponse> LanzarAsync(int viajeId, int usuarioId, LanzarPaseRequest req, CancellationToken ct = default);
    /// <summary>El pase vigente del viaje o null si no hay.</summary>
    Task<PaseListaResponse?> ObtenerActivoAsync(int viajeId, int usuarioId, CancellationToken ct = default);
    Task<PaseListaResponse> ConfirmarAsync(int paseId, int usuarioId, CancellationToken ct = default);
}

/// <summary>Panel de administración: usuarios y catálogo (RF-15).</summary>
public interface IAdminService
{
    Task<IReadOnlyList<UsuarioAdminResponse>> BuscarUsuariosAsync(string? texto, CancellationToken ct = default);
    Task<UsuarioAdminResponse> CambiarEstadoAsync(int adminId, int usuarioId, bool activo, CancellationToken ct = default);
    Task<IReadOnlyList<PlantillaDetalleResponse>> ListarPlantillasAsync(CancellationToken ct = default);
    Task<PlantillaDetalleResponse> CrearPlantillaAsync(PlantillaRequest req, CancellationToken ct = default);
    Task<PlantillaDetalleResponse> EditarPlantillaAsync(int id, PlantillaRequest req, CancellationToken ct = default);
    Task EliminarPlantillaAsync(int id, CancellationToken ct = default);
}
