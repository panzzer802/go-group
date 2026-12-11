using GoGroup.Api.Models.Entities;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;

namespace GoGroup.Api.Services.Interfaces;

// Los Services contienen las REGLAS DE NEGOCIO. Coordinan repositorios y lanzan
// excepciones de negocio (Common/Exceptions) cuando algo no se cumple.

public interface IAuthService
{
    Task<AuthResponse> RegistrarAsync(RegistroRequest req, CancellationToken ct = default);
    Task<AuthResponse> IniciarSesionAsync(LoginRequest req, CancellationToken ct = default);
    Task<AuthResponse> IniciarSesionConGoogleAsync(string idToken, CancellationToken ct = default);
    /// <summary>Sesión de solo lectura con una cuenta de la demo (Demo:CorreoInvitado).</summary>
    Task<AuthResponse> EntrarComoInvitadoAsync(CancellationToken ct = default);
}

public interface IUsuarioService
{
    Task<UsuarioResponse> ObtenerPerfilAsync(int usuarioId, CancellationToken ct = default);
    Task<UsuarioResponse> ActualizarPerfilAsync(int usuarioId, ActualizarPerfilRequest req, CancellationToken ct = default);
}

public interface IViajeService
{
    Task<IReadOnlyList<ViajeResumenResponse>> ListarMisViajesAsync(int usuarioId, CancellationToken ct = default);
    Task<ViajeDetalleResponse> ObtenerAsync(int viajeId, int usuarioId, CancellationToken ct = default);
    Task<ViajeDetalleResponse> CrearAsync(int usuarioId, CrearViajeRequest req, CancellationToken ct = default);
    /// <summary>Crea el viaje y copia las actividades de la plantilla (RF-14).</summary>
    Task<ViajeDetalleResponse> CrearDesdePlantillaAsync(int usuarioId, CrearViajeRequest req, PlantillaCatalogo plantilla, CancellationToken ct = default);
    Task<ViajeDetalleResponse> EditarAsync(int viajeId, int usuarioId, EditarViajeRequest req, CancellationToken ct = default);
    Task EliminarAsync(int viajeId, int usuarioId, CancellationToken ct = default);
    Task<ViajeResumenResponse> UnirseAsync(int usuarioId, string codigo, CancellationToken ct = default);
    Task<IReadOnlyList<MiembroResponse>> ListarMiembrosAsync(int viajeId, int usuarioId, CancellationToken ct = default);
    /// <summary>El organizador quita a un integrante, o un participante se sale a sí mismo.</summary>
    Task QuitarMiembroAsync(int viajeId, int usuarioIdAQuitar, int solicitanteId, CancellationToken ct = default);
    /// <summary>RF-06: el organizador le pasa su rol a otro integrante y queda como participante.</summary>
    Task<ViajeDetalleResponse> TransferirOrganizadorAsync(int viajeId, int nuevoOrganizadorId, int solicitanteId, CancellationToken ct = default);
}

public interface ICodigoInvitacionGenerador
{
    string Generar();
}
