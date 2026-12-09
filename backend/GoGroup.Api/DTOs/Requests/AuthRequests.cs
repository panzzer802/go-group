using System.ComponentModel.DataAnnotations;

namespace GoGroup.Api.DTOs.Requests;

// Los atributos validan el FORMATO (el Controller responde 400 automáticamente).
// Las reglas de negocio (contraseña segura, correo único…) se validan en AuthService.

public sealed record RegistroRequest(
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 80 caracteres.")]
    string Nombre,
    [Required(ErrorMessage = "El correo es obligatorio.")]
    [EmailAddress(ErrorMessage = "El correo no es válido.")]
    [StringLength(150, ErrorMessage = "El correo es demasiado largo.")]
    string Correo,
    [Required(ErrorMessage = "La contraseña es obligatoria.")]
    [StringLength(72, ErrorMessage = "La contraseña es demasiado larga.")]
    string Password);

public sealed record LoginRequest(
    [Required(ErrorMessage = "El correo es obligatorio.")] string Correo,
    [Required(ErrorMessage = "La contraseña es obligatoria.")] string Password);

public sealed record GoogleLoginRequest(
    [Required(ErrorMessage = "Falta el id_token de Google.")] string IdToken);

public sealed record ActualizarPerfilRequest(
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 80 caracteres.")]
    string Nombre,
    [StringLength(300, ErrorMessage = "La URL de la foto es demasiado larga.")]
    string? FotoUrl,
    [StringLength(30)]
    string? AvatarAnimal,
    // Accesorios del avatar (RF-03), p. ej. ["gorra", "lentes"]. Null = no cambiar; [] = quitar todos.
    IReadOnlyList<string>? AvatarAccesorios = null);

/// <summary>Token de notificaciones del dispositivo (RF-19), el que entrega expo-notifications.</summary>
public sealed record PushTokenRequest(
    [System.ComponentModel.DataAnnotations.Required(ErrorMessage = "Falta el token.")]
    [System.ComponentModel.DataAnnotations.StringLength(200, ErrorMessage = "El token es demasiado largo.")]
    string Token);
