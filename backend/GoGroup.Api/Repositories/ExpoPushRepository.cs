using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using GoGroup.Api.Repositories.Interfaces;

namespace GoGroup.Api.Repositories;

/// <summary>Configuración de RF-19 (sección "Push" de appsettings).</summary>
public sealed class PushSettings
{
    public const string Seccion = "Push";

    /// <summary>false = no se envía nada (por ejemplo, en pruebas).</summary>
    public bool Habilitado { get; set; } = true;

    /// <summary>Servicio de push de Expo: gratis; reenvía a Firebase (Android) y a APNs (iOS).</summary>
    public string UrlBase { get; set; } = "https://exp.host/";
}

/// <summary>
/// Envía notificaciones con el servicio de push de Expo (POST --/api/v2/push/send, hasta 100 por
/// petición). Regresa los tokens que Expo marca como DeviceNotRegistered para borrarlos.
/// </summary>
public sealed class ExpoPushRepository(HttpClient http) : IServicioPushExterno
{
    private const int PorPeticion = 100;

    private sealed record Mensaje(
        [property: JsonPropertyName("to")] string To,
        [property: JsonPropertyName("title")] string Title,
        [property: JsonPropertyName("body")] string Body,
        [property: JsonPropertyName("data")] IReadOnlyDictionary<string, string> Data,
        [property: JsonPropertyName("sound")] string Sound = "default",
        [property: JsonPropertyName("channelId")] string ChannelId = "default",
        [property: JsonPropertyName("priority")] string Priority = "high");

    private sealed record Ticket(string? Status, string? Message, JsonElement? Details);
    private sealed record Respuesta(List<Ticket>? Data);

    public async Task<IReadOnlyList<string>> EnviarAsync(IReadOnlyList<MensajePush> mensajes, CancellationToken ct = default)
    {
        var invalidos = new List<string>();
        foreach (var lote in mensajes.Chunk(PorPeticion))
        {
            using var r = await http.PostAsJsonAsync("--/api/v2/push/send",
                lote.Select(m => new Mensaje(m.Para, m.Titulo, m.Cuerpo, m.Datos)).ToList(), ct);
            r.EnsureSuccessStatusCode();
            var cuerpo = await r.Content.ReadFromJsonAsync<Respuesta>(new JsonSerializerOptions(JsonSerializerDefaults.Web), ct);
            // Los tickets vienen en el mismo orden que los mensajes.
            for (var i = 0; i < Math.Min(lote.Length, cuerpo?.Data?.Count ?? 0); i++)
            {
                var t = cuerpo!.Data![i];
                if (t.Status == "error" && t.Details is { ValueKind: JsonValueKind.Object } d
                    && d.TryGetProperty("error", out var e) && e.GetString() == "DeviceNotRegistered")
                    invalidos.Add(lote[i].Para);
            }
        }
        return invalidos;
    }
}
