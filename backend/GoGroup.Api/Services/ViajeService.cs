using GoGroup.Api.Almacenamiento;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>Reglas de negocio de los viajes y sus integrantes.</summary>
public sealed class ViajeService(
    IViajeRepository viajes,
    IMiembroViajeRepository miembros,
    ICodigoInvitacionGenerador generadorCodigo,
    TimeProvider reloj,
    IAportacionRepository aportaciones,
    IAlmacenamientoArchivos almacenamiento) : IViajeService
{
    /// <summary>Máximo de integrantes por viaje (RF-05).</summary>
    public const int MaxIntegrantes = 8;
    private const int IntentosCodigo = 10;

    public async Task<IReadOnlyList<ViajeResumenResponse>> ListarMisViajesAsync(int usuarioId, CancellationToken ct = default)
    {
        var lista = await viajes.ListarPorUsuarioAsync(usuarioId, ct);
        return lista.Select(r => r.Viaje.AResumen(r.TotalMiembros, r.MiRol, r.Aportaron)).ToList();
    }

    public async Task<ViajeDetalleResponse> ObtenerAsync(int viajeId, int usuarioId, CancellationToken ct = default)
    {
        var viaje = await viajes.ObtenerConMiembrosAsync(viajeId, ct) ?? throw ViajeNoEncontrado();
        var miMembresia = viaje.Miembros.FirstOrDefault(m => m.UsuarioId == usuarioId) ?? throw NoEsMiembro();
        return viaje.ADetalle(miMembresia.RolEnViaje);
    }

    public Task<ViajeDetalleResponse> CrearAsync(int usuarioId, CrearViajeRequest req, CancellationToken ct = default) =>
        CrearInternoAsync(usuarioId, req, null, ct);

    /// <summary>
    /// RF-14: crea el viaje con las actividades de la plantilla. La actividad del día N queda en
    /// FechaInicio + (N − 1). Viaje, organizador y actividades se guardan en un solo SaveChanges.
    /// </summary>
    public Task<ViajeDetalleResponse> CrearDesdePlantillaAsync(int usuarioId, CrearViajeRequest req, PlantillaCatalogo plantilla, CancellationToken ct = default) =>
        CrearInternoAsync(usuarioId, req, plantilla, ct);

    private async Task<ViajeDetalleResponse> CrearInternoAsync(int usuarioId, CrearViajeRequest req, PlantillaCatalogo? plantilla, CancellationToken ct)
    {
        ValidarFechasYPresupuesto(req.FechaInicio!.Value, req.FechaFin!.Value, req.PresupuestoPorPersona);
        var tipo = req.Tipo!.Value;
        var ahora = reloj.GetUtcNow().UtcDateTime;

        var viaje = new Viaje
        {
            Nombre = req.Nombre.Trim(),
            Destino = req.Destino.Trim(),
            Tipo = tipo,
            FechaInicio = req.FechaInicio.Value,
            FechaFin = req.FechaFin.Value,
            PresupuestoPorPersona = req.PresupuestoPorPersona,
            NumeroPersonas = tipo == TipoViaje.Grupal ? req.NumeroPersonas ?? 1 : (byte)1,
            // Solo los viajes grupales tienen código de invitación.
            CodigoInvitacion = tipo == TipoViaje.Grupal ? await GenerarCodigoUnicoAsync(ct) : null,
            CreadoPorId = usuarioId,
            FechaCreacion = ahora,
            PlantillaId = plantilla?.Id,
        };
        foreach (var a in plantilla?.Actividades ?? [])
        {
            var fecha = req.FechaInicio.Value.AddDays(a.Dia - 1);
            if (fecha > req.FechaFin.Value) continue; // por si la plantilla trae un día de más
            viaje.Actividades.Add(new Actividad
            {
                Titulo = a.Titulo,
                Fecha = fecha,
                HoraInicio = a.Hora,
                CostoEstimado = a.CostoEstimado,
                CreadoPorId = usuarioId,
            });
        }
        // Quien crea el viaje queda como Organizador (en uno individual es el único integrante).
        viaje.Miembros.Add(new MiembroViaje { UsuarioId = usuarioId, RolEnViaje = RolEnViaje.Organizador, FechaUnion = ahora });

        await viajes.AgregarAsync(viaje, ct);
        return await ObtenerAsync(viaje.Id, usuarioId, ct);
    }

    public async Task<ViajeDetalleResponse> EditarAsync(int viajeId, int usuarioId, EditarViajeRequest req, CancellationToken ct = default)
    {
        var viaje = await viajes.ObtenerConItinerarioAsync(viajeId, ct) ?? throw ViajeNoEncontrado();
        await ExigirOrganizadorAsync(viajeId, usuarioId, "editar el viaje", ct);
        ValidarFechasYPresupuesto(req.FechaInicio!.Value, req.FechaFin!.Value, req.PresupuestoPorPersona);
        AjustarItinerario(viaje, req.FechaInicio.Value, req.FechaFin.Value);

        viaje.Nombre = req.Nombre.Trim();
        viaje.Destino = req.Destino.Trim();
        viaje.FechaInicio = req.FechaInicio.Value;
        viaje.FechaFin = req.FechaFin.Value;
        viaje.PresupuestoPorPersona = req.PresupuestoPorPersona;
        if (req.NumeroPersonas is { } personas && viaje.Tipo == TipoViaje.Grupal) viaje.NumeroPersonas = personas;
        await viajes.GuardarCambiosAsync(ct);

        return await ObtenerAsync(viajeId, usuarioId, ct);
    }

    public async Task EliminarAsync(int viajeId, int usuarioId, CancellationToken ct = default)
    {
        var viaje = await viajes.ObtenerPorIdAsync(viajeId, ct) ?? throw ViajeNoEncontrado();
        await ExigirOrganizadorAsync(viajeId, usuarioId, "eliminar el viaje", ct);

        // La BD borra las aportaciones en cascada, pero los archivos de los comprobantes viven
        // fuera de la BD: se anotan antes y se borran después de eliminar el viaje.
        var comprobantes = (await aportaciones.ListarAsync(viajeId, ct))
            .Select(a => a.ComprobanteUrl).OfType<string>().ToList();
        await viajes.EliminarAsync(viaje, ct);

        foreach (var clave in comprobantes)
        {
            try { await almacenamiento.EliminarAsync(clave, CancellationToken.None); }
            catch (IOException) { /* un archivo bloqueado no debe impedir eliminar el viaje */ }
            catch (UnauthorizedAccessException) { }
        }
    }

    public async Task<ViajeResumenResponse> UnirseAsync(int usuarioId, string codigo, CancellationToken ct = default)
    {
        var normalizado = (codigo ?? string.Empty).Trim().ToUpperInvariant();
        if (!CodigoInvitacionGenerador.TieneFormatoValido(normalizado))
            throw new ValidacionException(CodigosError.CodigoInvalido,
                "El código debe tener 6 caracteres (letras y números, sin 0, O, 1 ni I).");

        var viaje = await viajes.ObtenerPorCodigoAsync(normalizado, ct)
                    ?? throw new NoEncontradoException(CodigosError.CodigoInvalido, "Ese código no existe. Revísalo.");

        var resultado = await miembros.AgregarSiHayCupoAsync(new MiembroViaje
        {
            ViajeId = viaje.Id,
            UsuarioId = usuarioId,
            RolEnViaje = RolEnViaje.Participante,
            FechaUnion = reloj.GetUtcNow().UtcDateTime,
        }, MaxIntegrantes, ct);

        return resultado switch
        {
            ResultadoUnion.Duplicado => throw new ConflictoException(CodigosError.YaEsMiembro, "Ya eres parte de este viaje."),
            ResultadoUnion.Lleno => throw new ConflictoException(CodigosError.ViajeLleno, $"El viaje ya tiene {MaxIntegrantes} integrantes."),
            _ => viaje.AResumen(
                await miembros.ContarAsync(viaje.Id, ct),
                RolEnViaje.Participante,
                await viajes.ContarAportaronAsync(viaje.Id, ct)),
        };
    }

    public async Task<IReadOnlyList<MiembroResponse>> ListarMiembrosAsync(int viajeId, int usuarioId, CancellationToken ct = default)
    {
        var viaje = await viajes.ObtenerPorIdAsync(viajeId, ct) ?? throw ViajeNoEncontrado();
        _ = await miembros.ObtenerAsync(viajeId, usuarioId, ct) ?? throw NoEsMiembro();
        ReglasViaje.ExigirGrupal(viaje, "La lista de integrantes");
        var lista = await miembros.ListarAsync(viajeId, ct);
        return lista.Select(m => m.ARespuesta()).ToList();
    }

    public async Task QuitarMiembroAsync(int viajeId, int usuarioIdAQuitar, int solicitanteId, CancellationToken ct = default)
    {
        var viaje = await viajes.ObtenerPorIdAsync(viajeId, ct) ?? throw ViajeNoEncontrado();
        var solicitante = await miembros.ObtenerAsync(viajeId, solicitanteId, ct) ?? throw NoEsMiembro();

        if (usuarioIdAQuitar == solicitanteId)
        {
            // Salirse a sí mismo: un participante puede; el organizador no (debe eliminar el viaje).
            if (solicitante.RolEnViaje == RolEnViaje.Organizador)
                throw new ValidacionException(CodigosError.OrganizadorNoPuedeSalir,
                    "El organizador no puede salirse del viaje. Primero pasa tu rol a otro integrante o, si ya no se realizará, elimínalo.");
            await miembros.EliminarAsync(solicitante, ct);
            return;
        }

        // Quitar a otra persona: solo en viajes grupales y solo el organizador.
        ReglasViaje.ExigirGrupal(viaje, "Quitar integrantes");
        if (solicitante.RolEnViaje != RolEnViaje.Organizador)
            throw new ProhibidoException(CodigosError.SoloOrganizador, "Solo el organizador puede quitar integrantes.");

        var objetivo = await miembros.ObtenerAsync(viajeId, usuarioIdAQuitar, ct)
                       ?? throw new NoEncontradoException(CodigosError.MiembroNoEncontrado, "Esa persona no es integrante del viaje.");
        if (objetivo.RolEnViaje == RolEnViaje.Organizador)
            throw new ValidacionException(CodigosError.SoloOrganizador, "No se puede quitar a un organizador del viaje.");

        // Quien fue expulsado conoce el código: se cambia para que no pueda volver a entrar.
        viaje.CodigoInvitacion = await GenerarCodigoUnicoAsync(ct);
        await miembros.EliminarAsync(objetivo, ct); // guarda las dos cosas en la misma transacción
    }

    /// <summary>
    /// RF-06: el organizador le da su rol a otro integrante y él queda como participante (así ya puede
    /// salir del viaje). Solo hay un organizador a la vez.
    /// </summary>
    public async Task<ViajeDetalleResponse> TransferirOrganizadorAsync(int viajeId, int nuevoOrganizadorId, int solicitanteId, CancellationToken ct = default)
    {
        var viaje = await viajes.ObtenerPorIdAsync(viajeId, ct) ?? throw ViajeNoEncontrado();
        var solicitante = await miembros.ObtenerAsync(viajeId, solicitanteId, ct) ?? throw NoEsMiembro();
        ReglasViaje.ExigirGrupal(viaje, "Cambiar de organizador");
        if (solicitante.RolEnViaje != RolEnViaje.Organizador)
            throw new ProhibidoException(CodigosError.SoloOrganizador, "Solo el organizador puede pasar su rol a otro integrante.");
        if (nuevoOrganizadorId == solicitanteId)
            throw new ValidacionException(CodigosError.Validacion, "Elige a otro integrante.");
        var nuevo = await miembros.ObtenerAsync(viajeId, nuevoOrganizadorId, ct)
                    ?? throw new NoEncontradoException(CodigosError.MiembroNoEncontrado, "Esa persona no es integrante del viaje.");

        nuevo.RolEnViaje = RolEnViaje.Organizador;
        solicitante.RolEnViaje = RolEnViaje.Participante;
        await viajes.GuardarCambiosAsync(ct);
        return await ObtenerAsync(viajeId, solicitanteId, ct);
    }

    // ---------- Reglas auxiliares ----------

    /// <summary>Duración máxima de un viaje (la app dibuja un botón por día).</summary>
    public const int MaxDias = 60;
    public static readonly DateOnly FechaMaxima = new(2100, 12, 31);

    /// <summary>
    /// Al cambiar las fechas nada del itinerario puede quedar escondido:
    /// - Si el viaje se mueve completo (misma duración), sus actividades y notas se mueven con él.
    /// - Si se acorta o se alarga, conservan su fecha; si alguna quedara fuera, se rechaza (409).
    /// </summary>
    private static void AjustarItinerario(Viaje viaje, DateOnly inicio, DateOnly fin)
    {
        var dias = inicio.DayNumber - viaje.FechaInicio.DayNumber;
        if (dias != 0 && fin.DayNumber - viaje.FechaFin.DayNumber == dias)
        {
            foreach (var a in viaje.Actividades) a.Fecha = a.Fecha.AddDays(dias);
            foreach (var n in viaje.Notas) n.Fecha = n.Fecha?.AddDays(dias);
            return;
        }

        bool Fuera(DateOnly f) => f < inicio || f > fin;
        var actividades = viaje.Actividades.Count(a => Fuera(a.Fecha));
        var notas = viaje.Notas.Count(n => n.Fecha is { } f && Fuera(f));
        if (actividades + notas > 0)
            throw new ConflictoException(CodigosError.ItinerarioFueraDeFechas,
                $"Con esas fechas quedarían fuera del viaje: {actividades} actividad(es) y {notas} nota(s) del día. " +
                "Cámbialas de día o elimínalas antes de acortar el viaje.");
    }

    private static void ValidarFechasYPresupuesto(DateOnly inicio, DateOnly fin, decimal? presupuesto)
    {
        if (fin < inicio)
            throw new ValidacionException(CodigosError.FechasInvalidas, "La fecha de fin no puede ser anterior a la de inicio.");
        if (fin > FechaMaxima)
            throw new ValidacionException(CodigosError.FechasInvalidas, "Revisa el año de las fechas.");
        if (fin.DayNumber - inicio.DayNumber + 1 > MaxDias)
            throw new ValidacionException(CodigosError.FechasInvalidas, $"Un viaje puede durar como máximo {MaxDias} días.");
        if (presupuesto is < 0)
            throw new ValidacionException(CodigosError.PresupuestoInvalido, "El presupuesto no puede ser negativo.");
        if (presupuesto is > 99_999_999.99m)
            throw new ValidacionException(CodigosError.PresupuestoInvalido, "El presupuesto es demasiado grande.");
        if (presupuesto.HasValue && decimal.Round(presupuesto.Value, 2) != presupuesto.Value)
            throw new ValidacionException(CodigosError.PresupuestoInvalido, "El presupuesto admite como máximo 2 decimales.");
    }

    private async Task ExigirOrganizadorAsync(int viajeId, int usuarioId, string accion, CancellationToken ct)
    {
        var miembro = await miembros.ObtenerAsync(viajeId, usuarioId, ct) ?? throw NoEsMiembro();
        if (miembro.RolEnViaje != RolEnViaje.Organizador)
            throw new ProhibidoException(CodigosError.SoloOrganizador, $"Solo el organizador puede {accion}.");
    }

    private async Task<string> GenerarCodigoUnicoAsync(CancellationToken ct)
    {
        for (var i = 0; i < IntentosCodigo; i++)
        {
            var codigo = generadorCodigo.Generar();
            if (!await viajes.ExisteCodigoAsync(codigo, ct)) return codigo;
        }
        // 32^6 ≈ 1,073 millones de combinaciones: llegar aquí es prácticamente imposible.
        throw new InvalidOperationException("No se pudo generar un código de invitación único.");
    }

    private static NoEncontradoException ViajeNoEncontrado() =>
        new(CodigosError.ViajeNoEncontrado, "El viaje no existe.");

    private static ProhibidoException NoEsMiembro() =>
        new(CodigosError.NoEsMiembro, "No eres integrante de este viaje.");
}
