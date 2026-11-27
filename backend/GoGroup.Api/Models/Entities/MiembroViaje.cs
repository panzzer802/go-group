using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.Models.Entities;

/// <summary>Tabla MiembrosViaje: relación muchos a muchos entre Usuarios y Viajes con el rol dentro del viaje.</summary>
public class MiembroViaje
{
    public int Id { get; set; }
    public int ViajeId { get; set; }
    public int UsuarioId { get; set; }
    public RolEnViaje RolEnViaje { get; set; }
    /// <summary>Verdadero cuando su aportación a la vaca fue confirmada.</summary>
    public bool Confirmado { get; set; }
    public DateTime FechaUnion { get; set; }

    public Viaje Viaje { get; set; } = null!;
    public Usuario Usuario { get; set; } = null!;
}
