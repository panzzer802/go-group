namespace GoGroup.Api.Models.Entities;

/// <summary>Tabla ArticulosEquipaje: lista de equipaje compartida del viaje (RF-22).</summary>
public class ArticuloEquipaje
{
    public int Id { get; set; }
    public int ViajeId { get; set; }
    public string Nombre { get; set; } = string.Empty;
    /// <summary>Quién lo lleva. Nulo = sin asignar (siempre en un viaje individual).</summary>
    public int? AsignadoAId { get; set; }
    public bool Empacado { get; set; }
    public int CreadoPorId { get; set; }
    public DateTime FechaCreacion { get; set; }

    public Viaje Viaje { get; set; } = null!;
    public Usuario? AsignadoA { get; set; }
    public Usuario CreadoPor { get; set; } = null!;
}
