namespace GoGroup.Api.Security;

/// <summary>Sección "Jwt" de la configuración. La clave (Jwt:Key) vive en user-secrets, nunca en el repositorio.</summary>
public sealed class JwtSettings
{
    public const string Seccion = "Jwt";

    public string Key { get; set; } = string.Empty;
    public string Issuer { get; set; } = "GoGroup.Api";
    public string Audience { get; set; } = "GoGroup.App";
    /// <summary>Vigencia del token (RNF-02: 24 horas).</summary>
    public int HorasVigencia { get; set; } = 24;
}

/// <summary>Sección "Google": client IDs aceptados como audiencia del id_token.</summary>
public sealed class GoogleSettings
{
    public const string Seccion = "Google";

    /// <summary>Uno o varios client IDs separados por coma (web, Android, iOS).</summary>
    public string ClientId { get; set; } = string.Empty;

    public string[] Audiencias() =>
        ClientId.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
}
