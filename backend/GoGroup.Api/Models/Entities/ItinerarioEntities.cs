namespace GoGroup.Api.Models.Entities;

/// <summary>Tabla Actividades: itinerario por día.</summary>
public class Actividad
{
    public int Id { get; set; }
    public int ViajeId { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string? Descripcion { get; set; }
    public DateOnly Fecha { get; set; }
    public TimeOnly? HoraInicio { get; set; }
    public string? Lugar { get; set; }
    public decimal? CostoEstimado { get; set; }
    /// <summary>Ubicación opcional para el mapa del día (RF-18); las dos o ninguna.</summary>
    public decimal? Latitud { get; set; }
    public decimal? Longitud { get; set; }
    public int CreadoPorId { get; set; }

    public Viaje Viaje { get; set; } = null!;
    public Usuario CreadoPor { get; set; } = null!;
    public ICollection<Nota> Notas { get; set; } = new List<Nota>();
}

/// <summary>Tabla Notas: asociadas a un día o a una actividad.</summary>
public class Nota
{
    public int Id { get; set; }
    public int ViajeId { get; set; }
    public int? ActividadId { get; set; }
    public DateOnly? Fecha { get; set; }
    public int UsuarioId { get; set; }
    public string Contenido { get; set; } = string.Empty;
    public DateTime FechaCreacion { get; set; }

    public Viaje Viaje { get; set; } = null!;
    public Actividad? Actividad { get; set; }
    public Usuario Usuario { get; set; } = null!;
}
