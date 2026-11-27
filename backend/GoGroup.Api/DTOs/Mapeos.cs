using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs;

/// <summary>Conversión de entidades a DTOs de respuesta (nunca se exponen las entidades).</summary>
public static class Mapeos
{
    public static UsuarioResponse ARespuesta(this Usuario u) =>
        new(u.Id, u.Nombre, u.Correo, u.FotoUrl, u.AvatarAnimal, u.Rol, u.ProveedorAuth);

    public static MiembroResponse ARespuesta(this MiembroViaje m) =>
        new(m.UsuarioId, m.Usuario.Nombre, m.Usuario.AvatarAnimal, m.Usuario.FotoUrl, m.RolEnViaje, m.FechaUnion);

    public static ViajeResumenResponse AResumen(this Viaje v, int totalMiembros, RolEnViaje miRol, decimal aportado) =>
        new(v.Id, v.Nombre, v.Destino, v.Tipo, v.FechaInicio, v.FechaFin, v.PresupuestoPorPersona, v.CodigoInvitacion,
            totalMiembros, miRol, CalcularAvanceVaca(v, totalMiembros, aportado));

    public static ViajeDetalleResponse ADetalle(this Viaje v, RolEnViaje miRol, decimal aportado)
    {
        var miembros = v.Miembros.OrderBy(m => m.FechaUnion).Select(m => m.ARespuesta()).ToList();
        return new(v.Id, v.Nombre, v.Destino, v.Tipo, v.FechaInicio, v.FechaFin, v.PresupuestoPorPersona, v.CodigoInvitacion,
            miembros.Count, miRol, CalcularAvanceVaca(v, miembros.Count, aportado), v.CreadoPorId, v.FechaCreacion, miembros);
    }

    /// <summary>
    /// Avance de la vaca = aportaciones confirmadas / (presupuesto por persona × integrantes), de 0 a 1.
    /// Solo aplica a viajes grupales con presupuesto.
    /// </summary>
    public static decimal? CalcularAvanceVaca(Viaje v, int totalMiembros, decimal aportado)
    {
        if (v.Tipo != TipoViaje.Grupal || v.PresupuestoPorPersona is not > 0 || totalMiembros == 0) return null;
        var meta = v.PresupuestoPorPersona.Value * totalMiembros;
        return Math.Round(Math.Min(1m, aportado / meta), 2);
    }
}
