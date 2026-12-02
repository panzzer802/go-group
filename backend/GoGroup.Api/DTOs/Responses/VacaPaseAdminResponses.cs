using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs.Responses;

public sealed record AportacionResponse(
    int Id,
    int UsuarioId,
    string UsuarioNombre,
    string? AvatarAnimal,
    decimal Monto,
    EstadoAportacion Estado,
    DateTime Fecha,
    // Ruta protegida del comprobante (null si no tiene): /api/aportaciones/{id}/comprobante
    string? ComprobanteUrl);

/// <summary>La vaca del viaje: progreso (integrantes que ya aportaron ÷ total), montos y aportaciones.</summary>
public sealed record VacaDetalleResponse(
    int Aportaron,
    int Total,
    decimal TotalConfirmado,
    decimal TotalPendiente,
    // Meta por persona: el presupuesto por persona del viaje (null si no tiene).
    decimal? MetaPorPersona,
    IReadOnlyList<AportacionResponse> Aportaciones);

public sealed record PersonaPaseResponse(int UsuarioId, string Nombre, string? AvatarAnimal, string? FotoUrl, DateTime? FechaHora);

public sealed record PaseListaResponse(
    int Id,
    string Mensaje,
    int CreadoPorId,
    string CreadoPorNombre,
    DateTime FechaHora,
    DateTime ExpiraEn,
    bool YoConfirme,
    IReadOnlyList<PersonaPaseResponse> Confirmados,
    IReadOnlyList<PersonaPaseResponse> Pendientes);

public sealed record UsuarioAdminResponse(
    int Id,
    string Nombre,
    string Correo,
    RolGlobal Rol,
    ProveedorAuth ProveedorAuth,
    bool Activo,
    DateTime FechaRegistro);
