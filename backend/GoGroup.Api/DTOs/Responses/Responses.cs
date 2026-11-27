using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs.Responses;

public sealed record UsuarioResponse(
    int Id,
    string Nombre,
    string Correo,
    string? FotoUrl,
    string? AvatarAnimal,
    RolGlobal Rol,
    ProveedorAuth ProveedorAuth);

public sealed record AuthResponse(string Token, DateTime ExpiraEn, UsuarioResponse Usuario);

public sealed record MiembroResponse(
    int UsuarioId,
    string Nombre,
    string? AvatarAnimal,
    string? FotoUrl,
    RolEnViaje RolEnViaje,
    DateTime FechaUnion);

public sealed record ViajeResumenResponse(
    int Id,
    string Nombre,
    string Destino,
    TipoViaje Tipo,
    DateOnly FechaInicio,
    DateOnly FechaFin,
    decimal? PresupuestoPorPersona,
    string? CodigoInvitacion,
    int TotalMiembros,
    RolEnViaje MiRol,
    // Avance de la vaca de 0 a 1 (null en viajes individuales o sin presupuesto).
    decimal? AvanceVaca);

public sealed record ViajeDetalleResponse(
    int Id,
    string Nombre,
    string Destino,
    TipoViaje Tipo,
    DateOnly FechaInicio,
    DateOnly FechaFin,
    decimal? PresupuestoPorPersona,
    string? CodigoInvitacion,
    int TotalMiembros,
    RolEnViaje MiRol,
    decimal? AvanceVaca,
    int CreadoPorId,
    DateTime FechaCreacion,
    IReadOnlyList<MiembroResponse> Miembros);
