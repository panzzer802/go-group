using System.Security.Claims;
using System.Text;
using GoGroup.Api.Models.Entities;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace GoGroup.Api.Security;

public interface IJwtTokenGenerator
{
    /// <summary>Genera un JWT HS256 con el id, correo y rol del usuario.</summary>
    (string Token, DateTime ExpiraEn) Generar(Usuario usuario);
}

/// <summary>Nombres de los claims que viajan dentro del JWT.</summary>
public static class Claims
{
    public const string Id = JwtRegisteredClaimNames.Sub;
    public const string Correo = JwtRegisteredClaimNames.Email;
    public const string Rol = "role";
    public const string Nombre = "name";
}

public sealed class JwtTokenGenerator(IOptions<JwtSettings> opciones, TimeProvider reloj) : IJwtTokenGenerator
{
    private readonly JwtSettings _cfg = opciones.Value;

    public (string Token, DateTime ExpiraEn) Generar(Usuario usuario)
    {
        var ahora = reloj.GetUtcNow().UtcDateTime;
        var expira = ahora.AddHours(_cfg.HorasVigencia);
        var credenciales = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_cfg.Key)),
            SecurityAlgorithms.HmacSha256);

        var descriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(
            [
                new Claim(Claims.Id, usuario.Id.ToString()),
                new Claim(Claims.Correo, usuario.Correo),
                new Claim(Claims.Rol, usuario.Rol.ToString()),
                new Claim(Claims.Nombre, usuario.Nombre),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            ]),
            Issuer = _cfg.Issuer,
            Audience = _cfg.Audience,
            IssuedAt = ahora,
            NotBefore = ahora,
            Expires = expira,
            SigningCredentials = credenciales,
        };

        return (new JsonWebTokenHandler().CreateToken(descriptor), expira);
    }
}
