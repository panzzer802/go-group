using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.Models.Entities;

/// <summary>
/// Tabla UsosIA: una fila por cada uso de las funciones con IA (RF-23 y RF-24). Sirve para el límite
/// diario por usuario y para saber cuántos tokens se gastaron (costo aproximado).
/// </summary>
public class UsoIA
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    public FuncionIA Funcion { get; set; }
    public DateTime Fecha { get; set; }
    public string Modelo { get; set; } = string.Empty;
    public int TokensEntrada { get; set; }
    public int TokensSalida { get; set; }

    public Usuario Usuario { get; set; } = null!;
}
