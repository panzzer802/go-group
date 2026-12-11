using System.Text.RegularExpressions;
using GoGroup.Api.Almacenamiento;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>Perfil del usuario: nombre, foto o avatar de animal.</summary>
public sealed class UsuarioService(IUsuarioRepository usuarios, IAlmacenamientoArchivos? almacenamiento = null) : IUsuarioService
{
    public const string CarpetaFotos = "fotos";
    /// <summary>Ruta de la API con la que se sirve una foto subida (se guarda en Usuarios.FotoUrl).</summary>
    public const string PrefijoFoto = "/api/usuarios/fotos/";
    private static readonly Regex NombreFoto = new("^[0-9a-f]{32}\\.(jpg|png)$", RegexOptions.Compiled);

    /// <summary>Avatares de animales disponibles (deben coincidir con mobile/src/theme/avatares.ts).</summary>
    public static readonly IReadOnlySet<string> AvataresValidos = new HashSet<string>
    {
        "panda", "zorro", "koala", "leon", "rana", "pinguino", "gato", "perro", "buho", "tigre", "conejo", "ajolote",
    };

    /// <summary>
    /// Accesorios del avatar por zona (deben coincidir con mobile/src/theme/avatares.ts). Máximo uno
    /// por zona: no se puede llevar gorra y sombrero a la vez.
    /// </summary>
    public static readonly IReadOnlyDictionary<string, string> ZonaDeAccesorio = new Dictionary<string, string>
    {
        ["gorra"] = "cabeza", ["sombrero"] = "cabeza", ["audifonos"] = "cabeza",
        ["lentes"] = "ojos",
        ["bufanda"] = "cuello", ["mono"] = "cuello",
    };

    public async Task<UsuarioResponse> ObtenerPerfilAsync(int usuarioId, CancellationToken ct = default)
    {
        var usuario = await usuarios.ObtenerPorIdAsync(usuarioId, ct) ?? throw UsuarioNoEncontrado();
        return usuario.ARespuesta();
    }

    public async Task<UsuarioResponse> ActualizarPerfilAsync(int usuarioId, ActualizarPerfilRequest req, CancellationToken ct = default)
    {
        var usuario = await usuarios.ObtenerPorIdAsync(usuarioId, ct) ?? throw UsuarioNoEncontrado();

        var avatar = string.IsNullOrWhiteSpace(req.AvatarAnimal) ? null : req.AvatarAnimal.Trim().ToLowerInvariant();
        if (avatar is not null && !AvataresValidos.Contains(avatar))
            throw new ValidacionException(CodigosError.AvatarInvalido, "Ese avatar no existe.");

        var foto = string.IsNullOrWhiteSpace(req.FotoUrl) ? null : req.FotoUrl.Trim();
        // Una foto subida (ruta de la API) solo se acepta si es la que ya tiene: no se puede apuntar a la de otro.
        var esSubida = foto is not null && foto.StartsWith(PrefijoFoto, StringComparison.Ordinal);
        if (esSubida && foto != usuario.FotoUrl)
            throw new ValidacionException(CodigosError.Validacion, "La URL de la foto no es válida.");
        if (foto is not null && !esSubida && !(Uri.TryCreate(foto, UriKind.Absolute, out var uri) && uri.Scheme is "https" or "http"))
            throw new ValidacionException(CodigosError.Validacion, "La URL de la foto no es válida.");

        if (req.AvatarAccesorios is not null) usuario.AvatarAccesorios = ValidarAccesorios(req.AvatarAccesorios);

        usuario.Nombre = req.Nombre.Trim();
        usuario.AvatarAnimal = avatar;
        var fotoAnterior = usuario.FotoUrl;
        usuario.FotoUrl = foto;
        await usuarios.GuardarCambiosAsync(ct);
        if (fotoAnterior != foto) await BorrarFotoSubidaAsync(fotoAnterior);
        return usuario.ARespuesta();
    }

    public async Task<UsuarioResponse> SubirFotoAsync(int usuarioId, ArchivoSubido? foto, CancellationToken ct = default)
    {
        var usuario = await usuarios.ObtenerPorIdAsync(usuarioId, ct) ?? throw UsuarioNoEncontrado();
        var disco = almacenamiento ?? throw new InvalidOperationException("No hay almacenamiento de archivos.");
        var (contenido, extension, tipo) = await AportacionService.LeerImagenAsync(foto, ct,
            "La foto", "Elige una foto JPG o PNG.", CodigosError.FotoInvalida);
        var guardado = await disco.GuardarAsync(contenido, CarpetaFotos, extension, tipo, ct);

        var anterior = usuario.FotoUrl;
        usuario.FotoUrl = PrefijoFoto + guardado.Clave[(CarpetaFotos.Length + 1)..];
        try
        {
            await usuarios.GuardarCambiosAsync(ct);
        }
        catch
        {
            await disco.EliminarAsync(guardado.Clave, CancellationToken.None);
            throw;
        }
        await BorrarFotoSubidaAsync(anterior);
        return usuario.ARespuesta();
    }

    public async Task<UsuarioResponse> QuitarFotoAsync(int usuarioId, CancellationToken ct = default)
    {
        var usuario = await usuarios.ObtenerPorIdAsync(usuarioId, ct) ?? throw UsuarioNoEncontrado();
        var anterior = usuario.FotoUrl;
        usuario.FotoUrl = null;
        await usuarios.GuardarCambiosAsync(ct);
        await BorrarFotoSubidaAsync(anterior);
        return usuario.ARespuesta();
    }

    public async Task<ArchivoLeido?> AbrirFotoAsync(string nombre, CancellationToken ct = default)
    {
        if (almacenamiento is null || !NombreFoto.IsMatch(nombre ?? string.Empty)) return null;
        return await almacenamiento.AbrirAsync($"{CarpetaFotos}/{nombre}", ct);
    }

    /// <summary>Borra del disco una foto subida que ya no se usa (las de Google no se tocan).</summary>
    private async Task BorrarFotoSubidaAsync(string? fotoUrl)
    {
        if (almacenamiento is null || fotoUrl is null || !fotoUrl.StartsWith(PrefijoFoto, StringComparison.Ordinal)) return;
        var nombre = fotoUrl[PrefijoFoto.Length..];
        if (!NombreFoto.IsMatch(nombre)) return;
        try { await almacenamiento.EliminarAsync($"{CarpetaFotos}/{nombre}", CancellationToken.None); }
        catch (IOException) { /* si no se puede borrar, queda huérfana; no afecta al usuario */ }
    }

    /// <summary>Normaliza y valida: claves conocidas, sin repetir y una por zona. Null si no lleva ninguno.</summary>
    internal static string? ValidarAccesorios(IReadOnlyList<string> accesorios)
    {
        var claves = accesorios.Select(a => (a ?? string.Empty).Trim().ToLowerInvariant()).Where(a => a.Length > 0).Distinct().ToList();
        if (claves.Any(c => !ZonaDeAccesorio.ContainsKey(c)))
            throw new ValidacionException(CodigosError.AccesorioInvalido, "Ese accesorio no existe.");
        if (claves.GroupBy(c => ZonaDeAccesorio[c]).Any(g => g.Count() > 1))
            throw new ValidacionException(CodigosError.AccesorioInvalido, "Solo puedes usar un accesorio por zona (cabeza, ojos y cuello).");
        return claves.Count == 0 ? null : string.Join(',', claves);
    }

    private static NoEncontradoException UsuarioNoEncontrado() =>
        new(CodigosError.UsuarioNoEncontrado, "El usuario no existe.");
}
