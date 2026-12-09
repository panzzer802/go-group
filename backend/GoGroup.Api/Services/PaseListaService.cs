using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>
/// Pase de lista (RF-13). Reglas: solo viajes grupales (400) e integrantes (403); solo el
/// organizador lo lanza (403) y queda confirmado de inmediato. El pase vigente es el más reciente
/// del viaje mientras no pasen <see cref="Vigencia"/>; uno nuevo reemplaza al anterior. Solo se
/// confirma el vigente (409 PASE_EXPIRADO) y una vez por persona (409 YA_CONFIRMO).
/// </summary>
public sealed class PaseListaService(
    IViajeRepository viajes,
    IMiembroViajeRepository miembros,
    IPaseListaRepository pases,
    TimeProvider reloj,
    IAvisosPush? avisos = null) : IPaseListaService
{
    /// <summary>Tiempo que un pase de lista acepta confirmaciones.</summary>
    public static readonly TimeSpan Vigencia = TimeSpan.FromHours(2);
    public const string MensajePredeterminado = "¿Ya están todos?";

    public async Task<PaseListaResponse> LanzarAsync(int viajeId, int usuarioId, LanzarPaseRequest req, CancellationToken ct = default)
    {
        var (viaje, yo) = await ExigirIntegranteGrupalAsync(viajeId, usuarioId, ct);
        if (!yo.EsOrganizador())
            throw new ProhibidoException(CodigosError.SoloOrganizador, "Solo el organizador puede lanzar el pase de lista.");

        var ahora = reloj.GetUtcNow().UtcDateTime;
        var pase = new PaseLista
        {
            ViajeId = viajeId,
            Mensaje = string.IsNullOrWhiteSpace(req.Mensaje) ? MensajePredeterminado : req.Mensaje.Trim(),
            CreadoPorId = usuarioId,
            FechaHora = ahora,
        };
        // Quien lanza el pase está presente.
        pase.Confirmaciones.Add(new ConfirmacionPase { UsuarioId = usuarioId, FechaHora = ahora });
        await pases.AgregarAsync(pase, ct);
        // RF-19: aviso a todos menos a quien lo lanzó (no bloquea si falla).
        avisos?.Encolar(new AvisoPush(viajeId, $"Pase de lista · {viaje.Nombre}", $"{pase.Mensaje} Toca para confirmar.",
            new Dictionary<string, string> { ["tipo"] = "pase", ["viajeId"] = viajeId.ToString(), ["paseId"] = pase.Id.ToString() }, Excluir: usuarioId));
        return await RespuestaAsync(pase.Id, usuarioId, ct);
    }

    public async Task<PaseListaResponse?> ObtenerActivoAsync(int viajeId, int usuarioId, CancellationToken ct = default)
    {
        await ExigirIntegranteGrupalAsync(viajeId, usuarioId, ct);
        var ultimo = await pases.ObtenerUltimoAsync(viajeId, ct);
        if (ultimo is null || !Vigente(ultimo)) return null;
        return ARespuesta(ultimo, usuarioId, await miembros.ListarAsync(viajeId, ct));
    }

    public async Task<PaseListaResponse> ConfirmarAsync(int paseId, int usuarioId, CancellationToken ct = default)
    {
        var pase = await pases.ObtenerAsync(paseId, ct)
                   ?? throw new NoEncontradoException(CodigosError.PaseNoEncontrado, "El pase de lista no existe.");
        await ExigirIntegranteGrupalAsync(pase.ViajeId, usuarioId, ct);

        var ultimo = await pases.ObtenerUltimoAsync(pase.ViajeId, ct);
        if (ultimo?.Id != pase.Id || !Vigente(pase))
            throw new ConflictoException(CodigosError.PaseExpirado, "Ese pase de lista ya terminó.");
        if (pase.Confirmaciones.Any(c => c.UsuarioId == usuarioId) ||
            !await pases.AgregarConfirmacionAsync(new ConfirmacionPase
            {
                PaseListaId = paseId,
                UsuarioId = usuarioId,
                FechaHora = reloj.GetUtcNow().UtcDateTime,
            }, ct))
            throw new ConflictoException(CodigosError.YaConfirmo, "Ya confirmaste que estás aquí.");

        return await RespuestaAsync(paseId, usuarioId, ct);
    }

    // ---------- Auxiliares ----------

    private bool Vigente(PaseLista p) => reloj.GetUtcNow().UtcDateTime - p.FechaHora < Vigencia;

    private async Task<(Viaje Viaje, MiembroViaje Miembro)> ExigirIntegranteGrupalAsync(int viajeId, int usuarioId, CancellationToken ct)
    {
        var (viaje, miembro) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, viajeId, usuarioId, ct);
        ReglasViaje.ExigirGrupal(viaje, "El pase de lista");
        return (viaje, miembro);
    }

    private async Task<PaseListaResponse> RespuestaAsync(int paseId, int usuarioId, CancellationToken ct)
    {
        var pase = (await pases.ObtenerAsync(paseId, ct))!;
        return ARespuesta(pase, usuarioId, await miembros.ListarAsync(pase.ViajeId, ct));
    }

    /// <summary>Confirmados en orden de llegada y pendientes = integrantes actuales que no han confirmado.</summary>
    private static PaseListaResponse ARespuesta(PaseLista p, int usuarioId, IReadOnlyList<MiembroViaje> integrantes)
    {
        var confirmados = p.Confirmaciones
            .OrderBy(c => c.FechaHora)
            .Select(c => new PersonaPaseResponse(c.UsuarioId, c.Usuario?.Nombre ?? string.Empty, c.Usuario?.AvatarAnimal, c.Usuario?.FotoUrl, c.FechaHora))
            .ToList();
        var ids = confirmados.Select(c => c.UsuarioId).ToHashSet();
        var pendientes = integrantes
            .Where(m => !ids.Contains(m.UsuarioId))
            .Select(m => new PersonaPaseResponse(m.UsuarioId, m.Usuario.Nombre, m.Usuario.AvatarAnimal, m.Usuario.FotoUrl, null))
            .ToList();
        return new PaseListaResponse(p.Id, p.Mensaje, p.CreadoPorId, p.CreadoPor?.Nombre ?? string.Empty, p.FechaHora, p.FechaHora + Vigencia,
            ids.Contains(usuarioId), confirmados, pendientes);
    }
}
