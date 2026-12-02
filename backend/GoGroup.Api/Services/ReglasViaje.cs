using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>Reglas de acceso que comparten todos los módulos que viven dentro de un viaje.</summary>
internal static class ReglasViaje
{
    /// <summary>404 si el viaje no existe; 403 si el usuario no es integrante (RNF-03).</summary>
    public static async Task<(Viaje Viaje, MiembroViaje Miembro)> ExigirIntegranteAsync(
        IViajeRepository viajes, IMiembroViajeRepository miembros, int viajeId, int usuarioId, CancellationToken ct)
    {
        var viaje = await viajes.ObtenerPorIdAsync(viajeId, ct)
                    ?? throw new NoEncontradoException(CodigosError.ViajeNoEncontrado, "El viaje no existe.");
        var miembro = await miembros.ObtenerAsync(viajeId, usuarioId, ct)
                      ?? throw new ProhibidoException(CodigosError.NoEsMiembro, "No eres integrante de este viaje.");
        return (viaje, miembro);
    }

    /// <summary>
    /// RF-17: las funciones de grupo (integrantes, pagos entre integrantes, vaca, votaciones y
    /// pase de lista) solo existen en viajes grupales. 400 SOLO_VIAJE_GRUPAL en un viaje individual.
    /// </summary>
    public static void ExigirGrupal(Viaje viaje, string funcion)
    {
        if (viaje.Tipo != TipoViaje.Grupal)
            throw new ValidacionException(CodigosError.SoloViajeGrupal, $"{funcion} solo está disponible en viajes grupales.");
    }

    public static bool EsOrganizador(this MiembroViaje miembro) => miembro.RolEnViaje == RolEnViaje.Organizador;
}
