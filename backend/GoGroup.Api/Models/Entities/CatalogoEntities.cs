namespace GoGroup.Api.Models.Entities;

/// <summary>Tabla PlantillasCatalogo: viajes recomendados que administra el equipo.</summary>
public class PlantillaCatalogo
{
    public int Id { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string Destino { get; set; } = string.Empty;
    public byte DuracionDias { get; set; }
    public byte PersonasMin { get; set; }
    public byte PersonasMax { get; set; }
    /// <summary>Costo estimado (referencial) por persona.</summary>
    public decimal CostoEstimadoPorPersona { get; set; }
    public string? Descripcion { get; set; }
    public string? ImagenUrl { get; set; }
    public bool Activa { get; set; } = true;

    public ICollection<ActividadPlantilla> Actividades { get; set; } = new List<ActividadPlantilla>();
    public ICollection<Viaje> Viajes { get; set; } = new List<Viaje>();
}

/// <summary>Tabla ActividadesPlantilla.</summary>
public class ActividadPlantilla
{
    public int Id { get; set; }
    public int PlantillaId { get; set; }
    public byte Dia { get; set; }
    public TimeOnly? Hora { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public decimal? CostoEstimado { get; set; }

    public PlantillaCatalogo Plantilla { get; set; } = null!;
}
