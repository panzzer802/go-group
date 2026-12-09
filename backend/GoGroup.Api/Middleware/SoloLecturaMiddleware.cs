using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.Security;

namespace GoGroup.Api.Middleware;

/// <summary>
/// "Probar la demo": el token de invitado solo puede consultar. Cualquier otro método (POST, PUT,
/// PATCH, DELETE) se rechaza aquí, antes de llegar a un controller, así que un endpoint nuevo
/// queda protegido sin hacer nada. Va después de UseAuthentication.
/// </summary>
public sealed class SoloLecturaMiddleware(RequestDelegate next)
{
    public Task InvokeAsync(HttpContext ctx)
    {
        var consulta = HttpMethods.IsGet(ctx.Request.Method) || HttpMethods.IsHead(ctx.Request.Method) || HttpMethods.IsOptions(ctx.Request.Method);
        if (!consulta && ctx.User.HasClaim(Claims.SoloLectura, "true"))
        {
            // RF-23/RF-24: la demo no gasta saldo de la IA.
            if (ctx.Request.Path.Value?.Contains("/ia/", StringComparison.OrdinalIgnoreCase) == true)
                throw new ProhibidoException(CodigosError.SoloLectura, "Las funciones con IA no están disponibles en la demo. Crea tu cuenta gratis para usarlas.");
            throw new ProhibidoException(CodigosError.SoloLectura, "Estás viendo la demo, que es de solo lectura. Crea tu cuenta para hacer cambios.");
        }
        return next(ctx);
    }
}
