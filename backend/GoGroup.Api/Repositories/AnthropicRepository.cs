using System.Text.Json;
using Anthropic;
using Anthropic.Models.Beta.Messages;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.Extensions.Options;

namespace GoGroup.Api.Repositories;

/// <summary>
/// Configuración de las funciones con IA (sección "Anthropic"). La clave (Anthropic:ApiKey) va SOLO en
/// user-secrets o en variables de entorno del servidor; nunca en appsettings, en el repositorio ni en la app.
/// </summary>
public sealed class AnthropicSettings
{
    public const string Seccion = "Anthropic";

    public string? ApiKey { get; set; }

    /// <summary>Modelo de Claude que se usa (Anthropic:Model).</summary>
    public string Model { get; set; } = "claude-sonnet-5-5";

    /// <summary>Tiempo máximo de espera por generación, contando el reintento.</summary>
    public int SegundosLimite { get; set; } = 60;

    /// <summary>Usos por usuario y por día de cada función con IA (itinerario y asistente).</summary>
    public int UsosPorDia { get; set; } = 5;
}

/// <summary>
/// Llama a la API de Anthropic (Messages) con el SDK oficial y salida estructurada: la respuesta debe
/// cumplir el esquema JSON que se manda. Si el modelo rechaza la petición por sus filtros de seguridad,
/// el servidor de Anthropic la reintenta con otro modelo (fallbacks "default"). Nunca registra la clave.
/// </summary>
public sealed class AnthropicRepository : IModeloIA
{
    private const string BetaFallback = "server-side-fallback-2026-07-01";
    private readonly AnthropicSettings _ajustes;
    private readonly AnthropicClient? _cliente;

    public AnthropicRepository(IOptions<AnthropicSettings> opciones)
    {
        _ajustes = opciones.Value;
        if (!string.IsNullOrWhiteSpace(_ajustes.ApiKey))
            _cliente = new AnthropicClient
            {
                ApiKey = _ajustes.ApiKey.Trim(),
                Timeout = TimeSpan.FromSeconds(_ajustes.SegundosLimite + 5), // el límite real lo pone el Service
                MaxRetries = 0, // el reintento lo decide el Service, dentro del tiempo límite
            };
    }

    public bool Configurado => _cliente is not null;

    public async Task<RespuestaModeloIA> GenerarJsonAsync(string sistema, string mensaje, IReadOnlyDictionary<string, JsonElement> esquema, int maxTokens, CancellationToken ct = default)
    {
        if (_cliente is null) throw new InvalidOperationException("Falta Anthropic:ApiKey.");

        var respuesta = await _cliente.Beta.Messages.Create(new MessageCreateParams
        {
            Model = _ajustes.Model,
            MaxTokens = maxTokens,
            Betas = [BetaFallback],
            Fallbacks = new Default(),
            System = sistema,
            Messages = [new BetaUserMessageParam { Content = mensaje }],
            OutputConfig = new BetaOutputConfig
            {
                // Esfuerzo bajo: respuesta más rápida y barata; alcanza para proponer actividades.
                Effort = Effort.Low,
                Format = new BetaJsonOutputFormat { Schema = esquema.ToDictionary() },
            },
        }, ct);

        var texto = string.Concat(respuesta.Content.Select(b => b.TryPickText(out var t) ? t.Text : string.Empty));
        return new RespuestaModeloIA(
            string.IsNullOrWhiteSpace(texto) ? null : texto,
            respuesta.Model.Raw() ?? _ajustes.Model,
            (int)respuesta.Usage.InputTokens,
            (int)respuesta.Usage.OutputTokens,
            respuesta.StopReason?.Raw());
    }
}
