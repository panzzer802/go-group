using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>
/// Votaciones (RF-12). Reglas: solo viajes grupales (400); solo integrantes (403); crear y cerrar
/// solo el organizador (403); de 2 a 8 opciones distintas (400); un voto por persona (409);
/// no se vota en una votación cerrada (409) ni por una opción de otra votación (400).
/// </summary>
public sealed class VotacionService(
    IViajeRepository viajes,
    IMiembroViajeRepository miembros,
    IVotacionRepository votaciones,
    TimeProvider reloj,
    IAvisosPush? avisos = null) : IVotacionService
{
    public const int MinOpciones = 2;
    public const int MaxOpciones = 8;

    public async Task<IReadOnlyList<VotacionResponse>> ListarAsync(int viajeId, int usuarioId, CancellationToken ct = default)
    {
        var (viaje, _) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, viajeId, usuarioId, ct);
        ReglasViaje.ExigirGrupal(viaje, "Las votaciones");
        var total = await miembros.ContarAsync(viajeId, ct);
        var lista = await votaciones.ListarAsync(viajeId, ct);
        return lista.Select(v => ARespuesta(v, usuarioId, total)).ToList();
    }

    public async Task<VotacionResponse> CrearAsync(int viajeId, int usuarioId, CrearVotacionRequest req, CancellationToken ct = default)
    {
        var (viaje, miembro) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, viajeId, usuarioId, ct);
        ReglasViaje.ExigirGrupal(viaje, "Las votaciones");
        ExigirOrganizador(miembro, "crear votaciones");

        var opciones = (req.Opciones ?? []).Select(o => (o ?? string.Empty).Trim()).Where(o => o.Length > 0).ToList();
        if (opciones.Count is < MinOpciones or > MaxOpciones)
            throw new ValidacionException(CodigosError.OpcionInvalida, $"La votación necesita de {MinOpciones} a {MaxOpciones} opciones.");
        if (opciones.Any(o => o.Length > 100))
            throw new ValidacionException(CodigosError.OpcionInvalida, "Cada opción admite como máximo 100 caracteres.");
        if (opciones.Distinct(StringComparer.OrdinalIgnoreCase).Count() != opciones.Count)
            throw new ValidacionException(CodigosError.OpcionInvalida, "Hay opciones repetidas.");

        var votacion = new Votacion { ViajeId = viajeId, Pregunta = req.Pregunta.Trim(), CreadaPorId = usuarioId, Abierta = true };
        foreach (var texto in opciones) votacion.Opciones.Add(new OpcionVotacion { Texto = texto });
        await votaciones.AgregarAsync(votacion, ct);
        avisos?.Encolar(new AvisoPush(viajeId, $"Nueva votación · {viaje.Nombre}", votacion.Pregunta,
            new Dictionary<string, string> { ["tipo"] = "votacion", ["viajeId"] = viajeId.ToString(), ["votacionId"] = votacion.Id.ToString() }, Excluir: usuarioId));

        return await RespuestaAsync(votacion.Id, usuarioId, ct);
    }

    public async Task<VotacionResponse> VotarAsync(int votacionId, int usuarioId, VotarRequest req, CancellationToken ct = default)
    {
        var votacion = await votaciones.ObtenerAsync(votacionId, ct) ?? throw VotacionNoEncontrada();
        var (viaje, _) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, votacion.ViajeId, usuarioId, ct);
        ReglasViaje.ExigirGrupal(viaje, "Las votaciones");

        if (!votacion.Abierta)
            throw new ConflictoException(CodigosError.VotacionCerrada, "La votación ya se cerró.");
        if (votacion.Opciones.All(o => o.Id != req.OpcionId))
            throw new ValidacionException(CodigosError.OpcionInvalida, "Esa opción no pertenece a esta votación.");
        if (votacion.Votos.Any(v => v.UsuarioId == usuarioId))
            throw YaVoto();

        var guardado = await votaciones.AgregarVotoAsync(new Voto
        {
            VotacionId = votacionId,
            OpcionId = req.OpcionId!.Value,
            UsuarioId = usuarioId,
            Fecha = reloj.GetUtcNow().UtcDateTime,
        }, ct);
        if (!guardado) throw YaVoto(); // dos votos al mismo tiempo: el índice único rechazó el segundo

        return await RespuestaAsync(votacionId, usuarioId, ct);
    }

    public async Task<VotacionResponse> CerrarAsync(int votacionId, int usuarioId, CancellationToken ct = default)
    {
        var votacion = await votaciones.ObtenerAsync(votacionId, ct) ?? throw VotacionNoEncontrada();
        var (_, miembro) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, votacion.ViajeId, usuarioId, ct);
        ExigirOrganizador(miembro, "cerrar votaciones");
        if (!votacion.Abierta)
            throw new ConflictoException(CodigosError.VotacionCerrada, "La votación ya estaba cerrada.");

        votacion.Abierta = false;
        votacion.FechaCierre = reloj.GetUtcNow().UtcDateTime;
        await votaciones.GuardarCambiosAsync(ct);
        return await RespuestaAsync(votacionId, usuarioId, ct);
    }

    // ---------- Auxiliares ----------

    private async Task<VotacionResponse> RespuestaAsync(int votacionId, int usuarioId, CancellationToken ct)
    {
        var v = (await votaciones.ObtenerAsync(votacionId, ct))!;
        return ARespuesta(v, usuarioId, await miembros.ContarAsync(v.ViajeId, ct));
    }

    private static void ExigirOrganizador(MiembroViaje miembro, string accion)
    {
        if (!miembro.EsOrganizador())
            throw new ProhibidoException(CodigosError.SoloOrganizador, $"Solo el organizador puede {accion}.");
    }

    private static VotacionResponse ARespuesta(Votacion v, int usuarioId, int totalIntegrantes) =>
        new(v.Id, v.ViajeId, v.Pregunta, v.Abierta, v.FechaCierre, v.CreadaPorId, v.CreadaPor?.Nombre ?? string.Empty,
            v.Votos.Count, totalIntegrantes,
            v.Votos.FirstOrDefault(x => x.UsuarioId == usuarioId)?.OpcionId,
            v.Opciones.OrderBy(o => o.Id).Select(o => new OpcionVotacionResponse(o.Id, o.Texto, v.Votos.Count(x => x.OpcionId == o.Id))).ToList());

    private static ConflictoException YaVoto() => new(CodigosError.YaVoto, "Ya votaste en esta votación.");

    private static NoEncontradoException VotacionNoEncontrada() =>
        new(CodigosError.VotacionNoEncontrada, "La votación no existe.");
}
