using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>Perfil del usuario: nombre, foto o avatar de animal.</summary>
public sealed class UsuarioService(IUsuarioRepository usuarios) : IUsuarioService
{
    /// <summary>Avatares de animales disponibles (deben coincidir con mobile/src/theme/avatares.ts).</summary>
    public static readonly IReadOnlySet<string> AvataresValidos = new HashSet<string>
    {
        "panda", "zorro", "koala", "leon", "rana", "pinguino", "gato", "perro", "buho", "tigre", "conejo", "ajolote",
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
        if (foto is not null && !(Uri.TryCreate(foto, UriKind.Absolute, out var uri) && uri.Scheme is "https" or "http"))
            throw new ValidacionException(CodigosError.Validacion, "La URL de la foto no es válida.");

        usuario.Nombre = req.Nombre.Trim();
        usuario.AvatarAnimal = avatar;
        usuario.FotoUrl = foto;
        await usuarios.GuardarCambiosAsync(ct);
        return usuario.ARespuesta();
    }

    private static NoEncontradoException UsuarioNoEncontrado() =>
        new(CodigosError.UsuarioNoEncontrado, "El usuario no existe.");
}
