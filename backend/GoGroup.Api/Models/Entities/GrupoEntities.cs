namespace GoGroup.Api.Models.Entities;

/// <summary>Tabla Votaciones.</summary>
public class Votacion
{
    public int Id { get; set; }
    public int ViajeId { get; set; }
    public string Pregunta { get; set; } = string.Empty;
    public int CreadaPorId { get; set; }
    public bool Abierta { get; set; } = true;
    public DateTime? FechaCierre { get; set; }

    public Viaje Viaje { get; set; } = null!;
    public Usuario CreadaPor { get; set; } = null!;
    public ICollection<OpcionVotacion> Opciones { get; set; } = new List<OpcionVotacion>();
    public ICollection<Voto> Votos { get; set; } = new List<Voto>();
}

/// <summary>Tabla OpcionesVotacion.</summary>
public class OpcionVotacion
{
    public int Id { get; set; }
    public int VotacionId { get; set; }
    public string Texto { get; set; } = string.Empty;

    public Votacion Votacion { get; set; } = null!;
    public ICollection<Voto> Votos { get; set; } = new List<Voto>();
}

/// <summary>Tabla Votos: un voto por persona en cada votación.</summary>
public class Voto
{
    public int Id { get; set; }
    public int VotacionId { get; set; }
    public int OpcionId { get; set; }
    public int UsuarioId { get; set; }
    public DateTime Fecha { get; set; }

    public Votacion Votacion { get; set; } = null!;
    public OpcionVotacion Opcion { get; set; } = null!;
    public Usuario Usuario { get; set; } = null!;
}

/// <summary>Tabla PasesLista ("¿Ya están todos?").</summary>
public class PaseLista
{
    public int Id { get; set; }
    public int ViajeId { get; set; }
    public string Mensaje { get; set; } = "¿Ya están todos?";
    public int CreadoPorId { get; set; }
    public DateTime FechaHora { get; set; }

    public Viaje Viaje { get; set; } = null!;
    public Usuario CreadoPor { get; set; } = null!;
    public ICollection<ConfirmacionPase> Confirmaciones { get; set; } = new List<ConfirmacionPase>();
}

/// <summary>Tabla ConfirmacionesPase (llave compuesta).</summary>
public class ConfirmacionPase
{
    public int PaseListaId { get; set; }
    public int UsuarioId { get; set; }
    public DateTime FechaHora { get; set; }

    public PaseLista PaseLista { get; set; } = null!;
    public Usuario Usuario { get; set; } = null!;
}
