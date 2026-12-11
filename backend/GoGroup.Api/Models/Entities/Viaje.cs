using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.Models.Entities;

/// <summary>Tabla Viajes.</summary>
public class Viaje
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Destino { get; set; } = string.Empty;
    public TipoViaje Tipo { get; set; }
    public DateOnly FechaInicio { get; set; }
    public DateOnly FechaFin { get; set; }
    public decimal? PresupuestoPorPersona { get; set; }
    /// <summary>Personas que viajan (para el presupuesto total); 1 en viajes individuales.</summary>
    public byte NumeroPersonas { get; set; } = 1;
    /// <summary>Código de 6 caracteres; nulo en viajes individuales.</summary>
    public string? CodigoInvitacion { get; set; }
    public int? PlantillaId { get; set; }
    public int CreadoPorId { get; set; }
    public DateTime FechaCreacion { get; set; }

    public PlantillaCatalogo? Plantilla { get; set; }
    public Usuario CreadoPor { get; set; } = null!;
    public ICollection<MiembroViaje> Miembros { get; set; } = new List<MiembroViaje>();
    public ICollection<Actividad> Actividades { get; set; } = new List<Actividad>();
    public ICollection<Nota> Notas { get; set; } = new List<Nota>();
    public ICollection<Gasto> Gastos { get; set; } = new List<Gasto>();
    public ICollection<Liquidacion> Liquidaciones { get; set; } = new List<Liquidacion>();
    public ICollection<Aportacion> Aportaciones { get; set; } = new List<Aportacion>();
    public ICollection<Votacion> Votaciones { get; set; } = new List<Votacion>();
    public ICollection<PaseLista> PasesLista { get; set; } = new List<PaseLista>();
    public ICollection<ArticuloEquipaje> Equipaje { get; set; } = new List<ArticuloEquipaje>();
}
