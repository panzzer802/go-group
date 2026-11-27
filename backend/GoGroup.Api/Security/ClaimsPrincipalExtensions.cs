using System.Security.Claims;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;

namespace GoGroup.Api.Security;

public static class ClaimsPrincipalExtensions
{
    /// <summary>Id del usuario autenticado (claim "sub" del JWT).</summary>
    public static int ObtenerUsuarioId(this ClaimsPrincipal usuario)
    {
        var valor = usuario.FindFirstValue(Claims.Id);
        return int.TryParse(valor, out var id)
            ? id
            : throw new NoAutorizadoException(CodigosError.NoAutenticado, "Tu sesión no es válida. Inicia sesión de nuevo.");
    }
}
