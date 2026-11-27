using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.Models.Entities;

/// <summary>Tabla Gastos.</summary>
public class Gasto
{
    public int Id { get; set; }
    public int ViajeId { get; set; }
    public int PagadoPorId { get; set; }
    public string Concepto { get; set; } = string.Empty;
    public decimal Monto { get; set; }
    public CategoriaGasto Categoria { get; set; }
    public DateTime Fecha { get; set; }

    public Viaje Viaje { get; set; } = null!;
    public Usuario PagadoPor { get; set; } = null!;
    public ICollection<GastoParticipante> Participantes { get; set; } = new List<GastoParticipante>();
}

/// <summary>Tabla GastoParticipantes (llave compuesta): permite los gastos opcionales.</summary>
public class GastoParticipante
{
    public int GastoId { get; set; }
    public int UsuarioId { get; set; }
    public decimal MontoAsignado { get; set; }

    public Gasto Gasto { get; set; } = null!;
    public Usuario Usuario { get; set; } = null!;
}

/// <summary>Tabla Liquidaciones: pagos entre integrantes para saldar deudas.</summary>
public class Liquidacion
{
    public int Id { get; set; }
    public int ViajeId { get; set; }
    public int DeUsuarioId { get; set; }
    public int AUsuarioId { get; set; }
    public decimal Monto { get; set; }
    public DateTime Fecha { get; set; }

    public Viaje Viaje { get; set; } = null!;
    public Usuario DeUsuario { get; set; } = null!;
    public Usuario AUsuario { get; set; } = null!;
}

/// <summary>Tabla Aportaciones: la "vaca" o fondo común.</summary>
public class Aportacion
{
    public int Id { get; set; }
    public int ViajeId { get; set; }
    public int UsuarioId { get; set; }
    public decimal Monto { get; set; }
    public string? ComprobanteUrl { get; set; }
    public EstadoAportacion Estado { get; set; } = EstadoAportacion.Pendiente;
    public DateTime Fecha { get; set; }

    public Viaje Viaje { get; set; } = null!;
    public Usuario Usuario { get; set; } = null!;
}
