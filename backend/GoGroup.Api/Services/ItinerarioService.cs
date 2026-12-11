using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>
/// Itinerario y notas. Reglas: solo integrantes (403), la fecha debe caer dentro del viaje (400)
/// y solo el creador o el organizador pueden editar o eliminar (403).
/// </summary>
public sealed class ItinerarioService(
    IViajeRepository viajes,
    IMiembroViajeRepository miembros,
    IItinerarioRepository itinerario,
    TimeProvider reloj) : IItinerarioService
{
    // ---------- Actividades (RF-07) ----------

    public async Task<IReadOnlyList<ActividadResponse>> ListarActividadesAsync(int viajeId, int usuarioId, DateOnly? fecha, CancellationToken ct = default)
    {
        await ExigirIntegranteAsync(viajeId, usuarioId, ct);
        var lista = await itinerario.ListarActividadesAsync(viajeId, fecha, ct);
        return lista.Select(ARespuesta).ToList();
    }

    public async Task<ActividadResponse> CrearActividadAsync(int viajeId, int usuarioId, ActividadRequest req, CancellationToken ct = default)
    {
        var (viaje, _) = await ExigirIntegranteAsync(viajeId, usuarioId, ct);
        ValidarFechaEnViaje(viaje, req.Fecha!.Value);
        ValidarUbicacion(req);

        var actividad = new Actividad { ViajeId = viajeId, CreadoPorId = usuarioId };
        Aplicar(actividad, req);
        await itinerario.AgregarActividadAsync(actividad, ct);

        var guardada = await itinerario.ObtenerActividadAsync(actividad.Id, ct);
        return ARespuesta(guardada!);
    }

    public async Task<ActividadResponse> EditarActividadAsync(int actividadId, int usuarioId, ActividadRequest req, CancellationToken ct = default)
    {
        var actividad = await itinerario.ObtenerActividadAsync(actividadId, ct) ?? throw ActividadNoEncontrada();
        var (viaje, miembro) = await ExigirIntegranteAsync(actividad.ViajeId, usuarioId, ct);
        ExigirCreadorUOrganizador(actividad.CreadoPorId, usuarioId, miembro, "editar esta actividad");
        ValidarFechaEnViaje(viaje, req.Fecha!.Value);
        ValidarUbicacion(req);

        Aplicar(actividad, req);
        await itinerario.GuardarCambiosAsync(ct);
        return ARespuesta(actividad);
    }

    public async Task EliminarActividadAsync(int actividadId, int usuarioId, CancellationToken ct = default)
    {
        var actividad = await itinerario.ObtenerActividadAsync(actividadId, ct) ?? throw ActividadNoEncontrada();
        var (_, miembro) = await ExigirIntegranteAsync(actividad.ViajeId, usuarioId, ct);
        ExigirCreadorUOrganizador(actividad.CreadoPorId, usuarioId, miembro, "eliminar esta actividad");
        await itinerario.EliminarActividadAsync(actividad, ct);
    }

    // ---------- Notas (RF-08) ----------

    public async Task<IReadOnlyList<NotaResponse>> ListarNotasAsync(int viajeId, int usuarioId, int? actividadId, DateOnly? fecha, CancellationToken ct = default)
    {
        await ExigirIntegranteAsync(viajeId, usuarioId, ct);
        var lista = await itinerario.ListarNotasAsync(viajeId, actividadId, fecha, ct);
        return lista.Select(ARespuesta).ToList();
    }

    public async Task<NotaResponse> CrearNotaAsync(int viajeId, int usuarioId, NotaRequest req, CancellationToken ct = default)
    {
        var (viaje, _) = await ExigirIntegranteAsync(viajeId, usuarioId, ct);

        if (req.ActividadId is null && req.Fecha is null)
            throw new ValidacionException(CodigosError.Validacion, "La nota debe ir ligada a una actividad o a un día del viaje.");

        if (req.ActividadId is { } actividadId)
        {
            var actividad = await itinerario.ObtenerActividadAsync(actividadId, ct);
            if (actividad is null || actividad.ViajeId != viajeId) throw ActividadNoEncontrada();
        }
        if (req.Fecha is { } fecha) ValidarFechaEnViaje(viaje, fecha);

        var nota = new Nota
        {
            ViajeId = viajeId,
            ActividadId = req.ActividadId,
            Fecha = req.Fecha,
            UsuarioId = usuarioId,
            Contenido = req.Contenido.Trim(),
            FechaCreacion = reloj.GetUtcNow().UtcDateTime,
        };
        await itinerario.AgregarNotaAsync(nota, ct);

        var guardada = await itinerario.ObtenerNotaAsync(nota.Id, ct);
        return ARespuesta(guardada!);
    }

    public async Task EliminarNotaAsync(int notaId, int usuarioId, CancellationToken ct = default)
    {
        var nota = await itinerario.ObtenerNotaAsync(notaId, ct)
                   ?? throw new NoEncontradoException(CodigosError.NotaNoEncontrada, "La nota no existe.");
        var (_, miembro) = await ExigirIntegranteAsync(nota.ViajeId, usuarioId, ct);
        ExigirCreadorUOrganizador(nota.UsuarioId, usuarioId, miembro, "eliminar esta nota");
        await itinerario.EliminarNotaAsync(nota, ct);
    }

    // ---------- Reglas auxiliares ----------

    private async Task<(Viaje Viaje, MiembroViaje Miembro)> ExigirIntegranteAsync(int viajeId, int usuarioId, CancellationToken ct)
    {
        var viaje = await viajes.ObtenerPorIdAsync(viajeId, ct)
                    ?? throw new NoEncontradoException(CodigosError.ViajeNoEncontrado, "El viaje no existe.");
        var miembro = await miembros.ObtenerAsync(viajeId, usuarioId, ct)
                      ?? throw new ProhibidoException(CodigosError.NoEsMiembro, "No eres integrante de este viaje.");
        return (viaje, miembro);
    }

    private static void ValidarFechaEnViaje(Viaje viaje, DateOnly fecha)
    {
        if (fecha < viaje.FechaInicio || fecha > viaje.FechaFin)
            throw new ValidacionException(CodigosError.FechaFueraDelViaje,
                $"La fecha debe estar entre {viaje.FechaInicio:dd/MM/yyyy} y {viaje.FechaFin:dd/MM/yyyy}.");
    }

    /// <summary>RF-18: la ubicación es opcional, pero va completa (latitud y longitud) o no va.</summary>
    private static void ValidarUbicacion(ActividadRequest req)
    {
        if (req.Latitud is null != req.Longitud is null)
            throw new ValidacionException(CodigosError.UbicacionIncompleta, "La ubicación necesita latitud y longitud, o ninguna de las dos.");
    }

    private static void ExigirCreadorUOrganizador(int creadorId, int usuarioId, MiembroViaje miembro, string accion)
    {
        if (creadorId != usuarioId && miembro.RolEnViaje != RolEnViaje.Organizador)
            throw new ProhibidoException(CodigosError.SoloCreadorUOrganizador,
                $"Solo quien la creó o el organizador pueden {accion}.");
    }

    private static void Aplicar(Actividad a, ActividadRequest req)
    {
        a.Titulo = req.Titulo.Trim();
        a.Descripcion = string.IsNullOrWhiteSpace(req.Descripcion) ? null : req.Descripcion.Trim();
        a.Fecha = req.Fecha!.Value;
        a.HoraInicio = req.HoraInicio;
        a.Lugar = string.IsNullOrWhiteSpace(req.Lugar) ? null : req.Lugar.Trim();
        a.CostoEstimado = req.CostoEstimado;
        a.Latitud = req.Latitud is { } lat ? Math.Round(lat, 6) : null;
        a.Longitud = req.Longitud is { } lon ? Math.Round(lon, 6) : null;
    }

    private static ActividadResponse ARespuesta(Actividad a) =>
        new(a.Id, a.ViajeId, a.Titulo, a.Descripcion, a.Fecha, a.HoraInicio, a.Lugar, a.CostoEstimado,
            a.CreadoPorId, a.CreadoPor?.Nombre ?? string.Empty, a.Notas.Count, a.Latitud, a.Longitud);

    private static NotaResponse ARespuesta(Nota n) =>
        new(n.Id, n.ViajeId, n.ActividadId, n.Fecha, n.UsuarioId, n.Usuario?.Nombre ?? string.Empty, n.Contenido, n.FechaCreacion);

    private static NoEncontradoException ActividadNoEncontrada() =>
        new(CodigosError.ActividadNoEncontrada, "La actividad no existe.");
}
