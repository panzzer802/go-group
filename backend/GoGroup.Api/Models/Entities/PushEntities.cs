namespace GoGroup.Api.Models.Entities;

/// <summary>
/// Tabla TokensPush: un token de Expo por dispositivo (RF-19). Un usuario puede tener varios
/// (celular y tableta); si otro usuario inicia sesión en el mismo celular, el token pasa a él.
/// </summary>
public class TokenPush
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    public string Token { get; set; } = string.Empty;
    public DateTime FechaActualizacion { get; set; }

    public Usuario Usuario { get; set; } = null!;
}
