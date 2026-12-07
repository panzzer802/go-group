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
/// Lista de equipaje compartida (RF-22). Reglas: solo integrantes (403); cualquier integrante agrega,
/// edita, asigna y marca como empacado; solo quien lo agregó o el organizador lo elimina (403); solo se
/// asigna a integrantes del viaje y nunca en un viaje individual (400); máximo 100 artículos (409).
/// </summary>
public sealed class EquipajeService(
    IViajeRepository viajes,
    IMiembroViajeRepository miembros,
    IEquipajeRepository equipaje,
    TimeProvider reloj) : IEquipajeService
{
    public const int MaxArticulos = 100;

    public async Task<IReadOnlyList<ArticuloEquipajeResponse>> ListarAsync(int viajeId, int usuarioId, CancellationToken ct = default)
    {
        await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, viajeId, usuarioId, ct);
        var lista = await equipaje.ListarAsync(viajeId, ct);
        return lista.Select(ARespuesta).ToList();
    }

    public async Task<ArticuloEquipajeResponse> CrearAsync(int viajeId, int usuarioId, ArticuloEquipajeRequest req, CancellationToken ct = default)
    {
        var (viaje, _) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, viajeId, usuarioId, ct);
        await ValidarAsignadoAsync(viaje, req.AsignadoAId, ct);
        if (await equipaje.ContarAsync(viajeId, ct) >= MaxArticulos)
            throw new ConflictoException(CodigosError.EquipajeLleno, $"La lista de equipaje admite como máximo {MaxArticulos} artículos.");

        var articulo = new ArticuloEquipaje
        {
            ViajeId = viajeId,
            Nombre = req.Nombre.Trim(),
            AsignadoAId = req.AsignadoAId,
            Empacado = req.Empacado,
            CreadoPorId = usuarioId,
            FechaCreacion = reloj.GetUtcNow().UtcDateTime,
        };
        await equipaje.AgregarAsync(articulo, ct);
        return ARespuesta((await equipaje.ObtenerAsync(articulo.Id, ct))!);
    }

    public async Task<ArticuloEquipajeResponse> EditarAsync(int articuloId, int usuarioId, ArticuloEquipajeRequest req, CancellationToken ct = default)
    {
        var articulo = await equipaje.ObtenerAsync(articuloId, ct) ?? throw ArticuloNoEncontrado();
        var (viaje, _) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, articulo.ViajeId, usuarioId, ct);
        await ValidarAsignadoAsync(viaje, req.AsignadoAId, ct);

        articulo.Nombre = req.Nombre.Trim();
        articulo.AsignadoAId = req.AsignadoAId;
        articulo.Empacado = req.Empacado;
        await equipaje.GuardarCambiosAsync(ct);
        return ARespuesta((await equipaje.ObtenerAsync(articulo.Id, ct))!);
    }

    public async Task EliminarAsync(int articuloId, int usuarioId, CancellationToken ct = default)
    {
        var articulo = await equipaje.ObtenerAsync(articuloId, ct) ?? throw ArticuloNoEncontrado();
        var (_, miembro) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, articulo.ViajeId, usuarioId, ct);
        if (articulo.CreadoPorId != usuarioId && !miembro.EsOrganizador())
            throw new ProhibidoException(CodigosError.SoloCreadorUOrganizador, "Solo quien lo agregó o el organizador pueden eliminar este artículo.");
        await equipaje.EliminarAsync(articulo, ct);
    }

    private async Task ValidarAsignadoAsync(Viaje viaje, int? asignadoAId, CancellationToken ct)
    {
        if (asignadoAId is not { } id) return;
        if (viaje.Tipo != TipoViaje.Grupal)
            throw new ValidacionException(CodigosError.SoloViajeGrupal, "En un viaje individual los artículos no se asignan a nadie.");
        if (await miembros.ObtenerAsync(viaje.Id, id, ct) is null)
            throw new ValidacionException(CodigosError.AsignadoNoEsMiembro, "Solo puedes asignar el artículo a un integrante del viaje.");
    }

    private static ArticuloEquipajeResponse ARespuesta(ArticuloEquipaje a) =>
        new(a.Id, a.ViajeId, a.Nombre, a.AsignadoAId, a.AsignadoA?.Nombre, a.Empacado, a.CreadoPorId, a.CreadoPor?.Nombre ?? string.Empty);

    private static NoEncontradoException ArticuloNoEncontrado() =>
        new(CodigosError.ArticuloNoEncontrado, "El artículo no existe.");
}
