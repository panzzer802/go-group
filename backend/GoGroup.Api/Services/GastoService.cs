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
/// Gastos compartidos (RF-09, CU-02). Reglas: solo integrantes (403); quien pagó y los
/// participantes deben ser integrantes actuales (400); al menos un participante (400);
/// el monto se divide en partes iguales al centavo; editar o eliminar solo quien pagó o el
/// organizador (403).
/// </summary>
public sealed class GastoService(
    IViajeRepository viajes,
    IMiembroViajeRepository miembros,
    IGastoRepository gastos,
    TimeProvider reloj,
    IAvisosPush? avisos = null) : IGastoService
{
    public async Task<IReadOnlyList<GastoResponse>> ListarAsync(int viajeId, int usuarioId, CancellationToken ct = default)
    {
        await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, viajeId, usuarioId, ct);
        var lista = await gastos.ListarAsync(viajeId, ct);
        return lista.Select(ARespuesta).ToList();
    }

    public async Task<GastoResponse> ObtenerAsync(int gastoId, int usuarioId, CancellationToken ct = default)
    {
        var gasto = await gastos.ObtenerAsync(gastoId, ct) ?? throw GastoNoEncontrado();
        await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, gasto.ViajeId, usuarioId, ct);
        return ARespuesta(gasto);
    }

    public async Task<GastoResponse> CrearAsync(int viajeId, int usuarioId, GastoRequest req, CancellationToken ct = default)
    {
        var (viaje, _) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, viajeId, usuarioId, ct);
        var reparto = await ValidarYRepartirAsync(viajeId, req, null, ct);

        var gasto = new Gasto
        {
            ViajeId = viajeId,
            Fecha = req.Fecha?.ToUniversalTime() ?? reloj.GetUtcNow().UtcDateTime,
        };
        Aplicar(gasto, req);
        foreach (var (id, monto) in reparto)
            gasto.Participantes.Add(new GastoParticipante { UsuarioId = id, MontoAsignado = monto });
        await gastos.AgregarAsync(gasto, ct);
        var guardado = (await gastos.ObtenerAsync(gasto.Id, ct))!;

        // RF-19: aviso a los participantes, salvo quien lo registró (en un viaje individual no hay a quién).
        if (viaje.Tipo == TipoViaje.Grupal)
            avisos?.Encolar(new AvisoPush(viajeId, $"Nuevo gasto · {viaje.Nombre}",
                $"{guardado.PagadoPor?.Nombre ?? "Alguien"} pagó {gasto.Concepto}: {gasto.Monto.ToString("C2", System.Globalization.CultureInfo.GetCultureInfo("es-MX"))}. Revisa cuánto te toca.",
                new Dictionary<string, string> { ["tipo"] = "gasto", ["viajeId"] = viajeId.ToString(), ["gastoId"] = gasto.Id.ToString() },
                Excluir: usuarioId, Solo: reparto.Keys.ToList()));

        return ARespuesta(guardado);
    }

    public async Task<GastoResponse> EditarAsync(int gastoId, int usuarioId, GastoRequest req, CancellationToken ct = default)
    {
        var gasto = await gastos.ObtenerAsync(gastoId, ct) ?? throw GastoNoEncontrado();
        var (_, miembro) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, gasto.ViajeId, usuarioId, ct);
        ExigirPagadorUOrganizador(gasto, usuarioId, miembro, "editar este gasto");
        var reparto = await ValidarYRepartirAsync(gasto.ViajeId, req, gasto, ct);

        Aplicar(gasto, req);
        if (req.Fecha is { } fecha) gasto.Fecha = fecha.ToUniversalTime();

        // La llave de GastoParticipantes es (GastoId, UsuarioId): se actualiza a quien sigue,
        // se quita a quien ya no participa y se agrega a los nuevos (no se puede borrar y
        // volver a insertar la misma llave en el mismo SaveChanges).
        foreach (var p in gasto.Participantes.Where(p => !reparto.ContainsKey(p.UsuarioId)).ToList())
            gasto.Participantes.Remove(p);
        foreach (var (id, monto) in reparto)
        {
            var existente = gasto.Participantes.FirstOrDefault(p => p.UsuarioId == id);
            if (existente is null) gasto.Participantes.Add(new GastoParticipante { UsuarioId = id, MontoAsignado = monto });
            else existente.MontoAsignado = monto;
        }
        await gastos.GuardarCambiosAsync(ct);

        return ARespuesta((await gastos.ObtenerAsync(gasto.Id, ct))!);
    }

    public async Task EliminarAsync(int gastoId, int usuarioId, CancellationToken ct = default)
    {
        var gasto = await gastos.ObtenerAsync(gastoId, ct) ?? throw GastoNoEncontrado();
        var (_, miembro) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, gasto.ViajeId, usuarioId, ct);
        ExigirPagadorUOrganizador(gasto, usuarioId, miembro, "eliminar este gasto");
        await gastos.EliminarAsync(gasto, ct);
    }

    // ---------- Reglas auxiliares ----------

    /// <summary>
    /// CU-02, flujos 6b y 6c: al menos un participante y todos (incluido quien pagó) deben ser
    /// integrantes actuales. Al editar también se acepta a quien ya estaba en el gasto aunque haya
    /// salido del viaje, para poder corregirlo. Devuelve usuario → monto asignado, en orden de id.
    /// </summary>
    private async Task<Dictionary<int, decimal>> ValidarYRepartirAsync(int viajeId, GastoRequest req, Gasto? existente, CancellationToken ct)
    {
        var participantes = (req.ParticipantesIds ?? []).Distinct().Order().ToList();
        if (participantes.Count == 0)
            throw new ValidacionException(CodigosError.SinParticipantes, "Elige al menos un participante del gasto.");

        var integrantes = (await miembros.ListarAsync(viajeId, ct)).Select(m => m.UsuarioId).ToHashSet();
        if (existente is not null)
        {
            integrantes.Add(existente.PagadoPorId);
            integrantes.UnionWith(existente.Participantes.Select(p => p.UsuarioId));
        }
        if (!integrantes.Contains(req.PagadoPorId!.Value))
            throw new ValidacionException(CodigosError.ParticipanteNoEsMiembro, "Quien pagó ya no es integrante del viaje.");
        if (participantes.Any(id => !integrantes.Contains(id)))
            throw new ValidacionException(CodigosError.ParticipanteNoEsMiembro, "Uno de los participantes ya no es integrante del viaje.");

        var montos = CalculadoraBalance.DividirEnPartesIguales(req.Monto!.Value, participantes.Count);
        return participantes.Zip(montos).ToDictionary(x => x.First, x => x.Second);
    }

    private static void ExigirPagadorUOrganizador(Gasto gasto, int usuarioId, MiembroViaje miembro, string accion)
    {
        if (gasto.PagadoPorId != usuarioId && !miembro.EsOrganizador())
            throw new ProhibidoException(CodigosError.SoloPagadorUOrganizador,
                $"Solo quien pagó o el organizador pueden {accion}.");
    }

    private static void Aplicar(Gasto g, GastoRequest req)
    {
        g.Concepto = req.Concepto.Trim();
        g.Monto = decimal.Round(req.Monto!.Value, 2, MidpointRounding.AwayFromZero);
        g.Categoria = req.Categoria!.Value;
        g.PagadoPorId = req.PagadoPorId!.Value;
    }

    internal static GastoResponse ARespuesta(Gasto g) =>
        new(g.Id, g.ViajeId, g.Concepto, g.Monto, g.Categoria, g.Fecha, g.PagadoPorId, g.PagadoPor?.Nombre ?? string.Empty,
            g.Participantes
                .OrderBy(p => p.UsuarioId)
                .Select(p => new ParticipanteGastoResponse(p.UsuarioId, p.Usuario?.Nombre ?? string.Empty, p.MontoAsignado))
                .ToList());

    private static NoEncontradoException GastoNoEncontrado() => new(CodigosError.GastoNoEncontrado, "El gasto no existe.");
}
