using GoGroup.Api.Almacenamiento;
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
/// La vaca (RF-11). Reglas: solo viajes grupales (400) e integrantes (403); el monto es mayor que
/// cero con 2 decimales (400); el comprobante es obligatorio y debe ser una imagen JPG o PNG de
/// hasta 5 MB, revisada por su contenido y no por su nombre (400); solo el organizador confirma
/// (403) y una aportación se confirma una vez (409). Al confirmarla, el integrante cuenta como
/// "ya aportó" (MiembrosViaje.Confirmado = 1). El comprobante solo lo ven los integrantes. Quien
/// registró una aportación puede eliminarla mientras siga pendiente (403 si no es suya, 409 si ya
/// se confirmó); se borra también su comprobante.
/// </summary>
public sealed class AportacionService(
    IViajeRepository viajes,
    IMiembroViajeRepository miembros,
    IAportacionRepository aportaciones,
    IAlmacenamientoArchivos almacenamiento,
    TimeProvider reloj,
    IAvisosPush? avisos = null) : IAportacionService
{
    public const long TamanoMaximo = 5 * 1024 * 1024;
    public const string Carpeta = "comprobantes";

    public async Task<VacaDetalleResponse> ObtenerVacaAsync(int viajeId, int usuarioId, CancellationToken ct = default)
    {
        var (viaje, _) = await ExigirIntegranteGrupalAsync(viajeId, usuarioId, ct);
        var integrantes = await miembros.ListarAsync(viajeId, ct);
        var lista = await aportaciones.ListarAsync(viajeId, ct);
        return new VacaDetalleResponse(
            integrantes.Count(m => lista.Any(a => a.UsuarioId == m.UsuarioId && a.Estado == EstadoAportacion.Confirmada)),
            integrantes.Count,
            lista.Where(a => a.Estado == EstadoAportacion.Confirmada).Sum(a => a.Monto),
            lista.Where(a => a.Estado == EstadoAportacion.Pendiente).Sum(a => a.Monto),
            viaje.PresupuestoPorPersona,
            lista.Select(ARespuesta).ToList());
    }

    public async Task<AportacionResponse> RegistrarAsync(int viajeId, int usuarioId, decimal? monto, ArchivoSubido? comprobante, CancellationToken ct = default)
    {
        await ExigirIntegranteGrupalAsync(viajeId, usuarioId, ct);
        if (monto is not { } m || m <= 0 || m > 99_999_999.99m || decimal.Round(m, 2) != m)
            throw new ValidacionException(CodigosError.MontoInvalido, "El monto debe ser mayor que cero y tener como máximo 2 decimales.");

        var (contenido, extension, tipo) = await LeerImagenAsync(comprobante, ct);
        var guardado = await almacenamiento.GuardarAsync(contenido, Carpeta, extension, tipo, ct);
        var aportacion = new Aportacion
        {
            ViajeId = viajeId,
            UsuarioId = usuarioId,
            Monto = m,
            ComprobanteUrl = guardado.Clave,
            Estado = EstadoAportacion.Pendiente,
            Fecha = reloj.GetUtcNow().UtcDateTime,
        };
        try
        {
            await aportaciones.AgregarAsync(aportacion, ct);
        }
        catch
        {
            // Si la BD falla, no se deja un archivo huérfano en el disco.
            await almacenamiento.EliminarAsync(guardado.Clave, CancellationToken.None);
            throw;
        }
        return ARespuesta((await aportaciones.ObtenerAsync(aportacion.Id, ct))!);
    }

    public async Task<AportacionResponse> ConfirmarAsync(int aportacionId, int usuarioId, CancellationToken ct = default)
    {
        var aportacion = await aportaciones.ObtenerAsync(aportacionId, ct) ?? throw AportacionNoEncontrada();
        var (viaje, yo) = await ExigirIntegranteGrupalAsync(aportacion.ViajeId, usuarioId, ct);
        if (!yo.EsOrganizador())
            throw new ProhibidoException(CodigosError.SoloOrganizador, "Solo el organizador puede confirmar aportaciones.");
        if (aportacion.Estado == EstadoAportacion.Confirmada)
            throw new ConflictoException(CodigosError.AportacionYaConfirmada, "Esa aportación ya estaba confirmada.");

        aportacion.Estado = EstadoAportacion.Confirmada;
        // El avance de la vaca se calcula desde las aportaciones; Confirmado se conserva por el diccionario de datos.
        var aportante = await miembros.ObtenerAsync(aportacion.ViajeId, aportacion.UsuarioId, ct);
        if (aportante is not null) aportante.Confirmado = true;
        await aportaciones.GuardarCambiosAsync(ct);
        // RF-19: aviso solo a quien aportó.
        avisos?.Encolar(new AvisoPush(aportacion.ViajeId, $"Aportación confirmada · {viaje.Nombre}",
            $"El organizador confirmó tu aportación de {aportacion.Monto.ToString("C2", System.Globalization.CultureInfo.GetCultureInfo("es-MX"))} a la vaca.",
            new Dictionary<string, string> { ["tipo"] = "aportacion", ["viajeId"] = aportacion.ViajeId.ToString() }, Solo: [aportacion.UsuarioId]));
        return ARespuesta(aportacion);
    }

    public async Task EliminarAsync(int aportacionId, int usuarioId, CancellationToken ct = default)
    {
        var aportacion = await aportaciones.ObtenerAsync(aportacionId, ct) ?? throw AportacionNoEncontrada();
        await ExigirIntegranteGrupalAsync(aportacion.ViajeId, usuarioId, ct);
        if (aportacion.UsuarioId != usuarioId)
            throw new ProhibidoException(CodigosError.SoloQuienAporto, "Solo quien registró la aportación puede eliminarla.");
        if (aportacion.Estado == EstadoAportacion.Confirmada)
            throw new ConflictoException(CodigosError.AportacionYaConfirmada, "La aportación ya fue confirmada; ya no se puede eliminar.");

        var clave = aportacion.ComprobanteUrl;
        await aportaciones.EliminarAsync(aportacion, ct);
        if (clave is not null)
        {
            try { await almacenamiento.EliminarAsync(clave, CancellationToken.None); }
            catch (IOException) { /* el registro ya se borró; un archivo bloqueado no revierte la operación */ }
            catch (UnauthorizedAccessException) { }
        }
    }

    public async Task<ArchivoLeido> AbrirComprobanteAsync(int aportacionId, int usuarioId, CancellationToken ct = default)
    {
        var aportacion = await aportaciones.ObtenerAsync(aportacionId, ct) ?? throw AportacionNoEncontrada();
        await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, aportacion.ViajeId, usuarioId, ct);
        if (aportacion.ComprobanteUrl is null) throw ComprobanteNoEncontrado();
        return await almacenamiento.AbrirAsync(aportacion.ComprobanteUrl, ct) ?? throw ComprobanteNoEncontrado();
    }

    // ---------- Auxiliares ----------

    private async Task<(Viaje Viaje, MiembroViaje Miembro)> ExigirIntegranteGrupalAsync(int viajeId, int usuarioId, CancellationToken ct)
    {
        var (viaje, miembro) = await ReglasViaje.ExigirIntegranteAsync(viajes, miembros, viajeId, usuarioId, ct);
        ReglasViaje.ExigirGrupal(viaje, "La vaca");
        return (viaje, miembro);
    }

    /// <summary>
    /// Lee el archivo completo (máximo 5 MB) y reconoce el tipo por sus primeros bytes ("número
    /// mágico"): FF D8 FF = JPG y 89 50 4E 47 = PNG. Un .exe renombrado a .jpg se rechaza.
    /// </summary>
    internal static async Task<(MemoryStream Contenido, string Extension, string Tipo)> LeerImagenAsync(ArchivoSubido? archivo, CancellationToken ct,
        string sujeto = "El comprobante", string faltante = "Adjunta la foto del comprobante.", string codigo = CodigosError.ComprobanteInvalido)
    {
        if (archivo is null || archivo.Tamano == 0)
            throw new ValidacionException(codigo, faltante);
        if (archivo.Tamano > TamanoMaximo)
            throw new ValidacionException(codigo, $"{sujeto} no puede pesar más de 5 MB.");

        var memoria = new MemoryStream();
        await archivo.Contenido.CopyToAsync(memoria, ct);
        if (memoria.Length > TamanoMaximo)
            throw new ValidacionException(codigo, $"{sujeto} no puede pesar más de 5 MB.");

        var b = memoria.GetBuffer();
        memoria.Position = 0;
        if (memoria.Length >= 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return (memoria, ".jpg", "image/jpeg");
        if (memoria.Length >= 8 && b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47 && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A)
            return (memoria, ".png", "image/png");
        throw new ValidacionException(codigo, $"{sujeto} debe ser una imagen JPG o PNG.");
    }

    private static AportacionResponse ARespuesta(Aportacion a) =>
        new(a.Id, a.UsuarioId, a.Usuario?.Nombre ?? string.Empty, a.Usuario?.AvatarAnimal, a.Monto, a.Estado, a.Fecha,
            a.ComprobanteUrl is null ? null : $"/api/aportaciones/{a.Id}/comprobante");

    private static NoEncontradoException AportacionNoEncontrada() =>
        new(CodigosError.AportacionNoEncontrada, "La aportación no existe.");

    private static NoEncontradoException ComprobanteNoEncontrado() =>
        new(CodigosError.AportacionNoEncontrada, "Esta aportación no tiene comprobante.");
}
