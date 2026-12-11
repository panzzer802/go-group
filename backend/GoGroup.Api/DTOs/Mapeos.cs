using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs;

/// <summary>Conversión de entidades a DTOs de respuesta (nunca se exponen las entidades).</summary>
public static class Mapeos
{
    public static UsuarioResponse ARespuesta(this Usuario u) =>
        new(u.Id, u.Nombre, u.Correo, u.FotoUrl, u.AvatarAnimal, u.Rol, u.ProveedorAuth, Accesorios(u.AvatarAccesorios));

    public static MiembroResponse ARespuesta(this MiembroViaje m) =>
        new(m.UsuarioId, m.Usuario.Nombre, m.Usuario.AvatarAnimal, m.Usuario.FotoUrl, m.RolEnViaje, m.FechaUnion,
            Accesorios(m.Usuario.AvatarAccesorios));

    /// <summary>Usuarios.AvatarAccesorios se guarda como texto separado por comas ("gorra,lentes").</summary>
    public static IReadOnlyList<string> Accesorios(string? guardado) =>
        string.IsNullOrWhiteSpace(guardado) ? [] : guardado.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

    public static ViajeResumenResponse AResumen(this Viaje v, int totalMiembros, RolEnViaje miRol, int aportaron) =>
        new(v.Id, v.Nombre, v.Destino, v.Tipo, v.FechaInicio, v.FechaFin, v.PresupuestoPorPersona, v.CodigoInvitacion,
            totalMiembros, miRol, CalcularVaca(v, totalMiembros, aportaron), v.NumeroPersonas);

    /// <summary>Requiere el viaje con sus Miembros (y el Usuario de cada uno) ya cargados.</summary>
    public static ViajeDetalleResponse ADetalle(this Viaje v, RolEnViaje miRol)
    {
        var miembros = v.Miembros.OrderBy(m => m.FechaUnion).Select(m => m.ARespuesta()).ToList();
        var aportaron = v.Miembros.Count(m => v.Aportaciones.Any(a => a.UsuarioId == m.UsuarioId && a.Estado == EstadoAportacion.Confirmada));
        return new(v.Id, v.Nombre, v.Destino, v.Tipo, v.FechaInicio, v.FechaFin, v.PresupuestoPorPersona, v.CodigoInvitacion,
            miembros.Count, miRol, CalcularVaca(v, miembros.Count, aportaron), v.CreadoPorId, v.FechaCreacion, miembros, v.NumeroPersonas);
    }

    /// <summary>
    /// Progreso de la vaca = integrantes que ya aportaron (con una aportación confirmada) de un total de integrantes.
    /// No depende del presupuesto; solo existe en viajes grupales.
    /// </summary>
    public static VacaResponse? CalcularVaca(Viaje v, int totalMiembros, int aportaron)
    {
        if (v.Tipo != TipoViaje.Grupal || totalMiembros <= 0) return null;
        return new VacaResponse(Math.Clamp(aportaron, 0, totalMiembros), totalMiembros);
    }
}
