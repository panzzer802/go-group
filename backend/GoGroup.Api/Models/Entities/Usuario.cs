using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.Models.Entities;

/// <summary>Tabla Usuarios.</summary>
public class Usuario
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Correo { get; set; } = string.Empty;
    /// <summary>Hash BCrypt; nulo si la cuenta es de Google.</summary>
    public string? PasswordHash { get; set; }
    public ProveedorAuth ProveedorAuth { get; set; } = ProveedorAuth.Local;
    public string? FotoUrl { get; set; }
    public string? AvatarAnimal { get; set; }
    /// <summary>Accesorios del avatar en formato JSON.</summary>
    public string? AvatarAccesorios { get; set; }
    public RolGlobal Rol { get; set; } = RolGlobal.Usuario;
    public bool Activo { get; set; } = true;
    public DateTime FechaRegistro { get; set; }

    public ICollection<MiembroViaje> Membresias { get; set; } = new List<MiembroViaje>();
}
