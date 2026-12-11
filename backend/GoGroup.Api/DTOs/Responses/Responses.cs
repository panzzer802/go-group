using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs.Responses;

public sealed record UsuarioResponse(
    int Id,
    string Nombre,
    string Correo,
    string? FotoUrl,
    string? AvatarAnimal,
    RolGlobal Rol,
    ProveedorAuth ProveedorAuth,
    IReadOnlyList<string> AvatarAccesorios);

/// <summary>Sesión iniciada. SoloLectura = true en la demo de invitado: el servidor rechaza cualquier cambio.</summary>
public sealed record AuthResponse(string Token, DateTime ExpiraEn, UsuarioResponse Usuario, bool SoloLectura = false);

public sealed record MiembroResponse(
    int UsuarioId,
    string Nombre,
    string? AvatarAnimal,
    string? FotoUrl,
    RolEnViaje RolEnViaje,
    DateTime FechaUnion,
    IReadOnlyList<string> AvatarAccesorios);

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
    // Progreso de la vaca: cuántos integrantes ya aportaron (null en viajes individuales).
    VacaResponse? Vaca,
    int NumeroPersonas);

/// <summary>Progreso de la vaca: integrantes con su aportación confirmada (Aportaciones.Estado = 'Confirmada') de un total.</summary>
public sealed record VacaResponse(int Aportaron, int Total);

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
    VacaResponse? Vaca,
    int CreadoPorId,
    DateTime FechaCreacion,
    IReadOnlyList<MiembroResponse> Miembros,
    int NumeroPersonas);
