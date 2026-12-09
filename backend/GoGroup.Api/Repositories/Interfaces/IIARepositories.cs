using System.Text.Json;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.Repositories.Interfaces;

/// <summary>Usos de las funciones con IA (tabla UsosIA).</summary>
public interface IUsoIARepository
{
    Task<int> ContarDesdeAsync(int usuarioId, FuncionIA funcion, DateTime desdeUtc, CancellationToken ct = default);
    Task AgregarAsync(UsoIA uso, CancellationToken ct = default);
    Task GuardarCambiosAsync(CancellationToken ct = default);
    Task EliminarAsync(UsoIA uso, CancellationToken ct = default);
}

/// <summary>Lo que regresa el modelo: el JSON pedido y los tokens que costó.</summary>
public sealed record RespuestaModeloIA(string? Json, string Modelo, int TokensEntrada, int TokensSalida, string? MotivoFin);

/// <summary>
/// Modelo de lenguaje externo (Anthropic). Solo vive en el servidor: la clave nunca llega a la app.
/// Lanza una excepción si el servicio no responde.
/// </summary>
public interface IModeloIA
{
    /// <summary>false si no hay clave configurada (Anthropic:ApiKey).</summary>
    bool Configurado { get; }

    /// <summary>Pide una respuesta que cumpla el esquema JSON indicado (salida estructurada).</summary>
    Task<RespuestaModeloIA> GenerarJsonAsync(string sistema, string mensaje, IReadOnlyDictionary<string, JsonElement> esquema, int maxTokens, CancellationToken ct = default);
}
