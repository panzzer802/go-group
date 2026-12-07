using System.Net.Http.Json;
using System.Text.Json;
using GoGroup.Api.Repositories.Interfaces;
using Microsoft.Extensions.Options;

namespace GoGroup.Api.Repositories;

/// <summary>Configuración de RF-21 (sección "Monedas" de appsettings).</summary>
public sealed class MonedasSettings
{
    public const string Seccion = "Monedas";

    /// <summary>API gratuita y sin clave del Banco Central Europeo (frankfurter.dev).</summary>
    public string UrlBase { get; set; } = "https://api.frankfurter.dev/v1/";

    /// <summary>Archivo con el último tipo de cambio descargado (relativo a la carpeta de la API).</summary>
    public string Archivo { get; set; } = "App_Data/tipos-cambio.json";
}

/// <summary>Descarga los tipos de cambio de Frankfurter: GET latest?base=MXN&amp;symbols=USD,EUR…</summary>
public sealed class FrankfurterRepository(HttpClient http, TimeProvider reloj) : ITiposCambioExternos
{
    private sealed record Respuesta(string Base, DateOnly Date, Dictionary<string, decimal> Rates);

    public async Task<TiposCambio> DescargarAsync(IReadOnlyCollection<string> monedas, CancellationToken ct = default)
    {
        var simbolos = string.Join(',', monedas.Where(m => m != "MXN"));
        var r = await http.GetFromJsonAsync<Respuesta>($"latest?base=MXN&symbols={simbolos}", ct)
                ?? throw new InvalidOperationException("Frankfurter respondió vacío.");
        if (r.Base != "MXN" || r.Rates.Count == 0 || r.Rates.Values.Any(t => t <= 0))
            throw new InvalidOperationException("Frankfurter respondió datos inválidos.");
        var tasas = new Dictionary<string, decimal>(r.Rates) { ["MXN"] = 1m };
        return new TiposCambio(r.Date, reloj.GetUtcNow().UtcDateTime, tasas);
    }
}

/// <summary>Guarda el último tipo de cambio en un archivo JSON (sobrevive a reinicios de la API).</summary>
public sealed class TiposCambioArchivoRepository(IOptions<MonedasSettings> opciones, IHostEnvironment entorno, ILogger<TiposCambioArchivoRepository> log) : ITiposCambioGuardados
{
    private readonly string _ruta = Path.Combine(entorno.ContentRootPath, opciones.Value.Archivo);

    public async Task<TiposCambio?> LeerAsync(CancellationToken ct = default)
    {
        if (!File.Exists(_ruta)) return null;
        try
        {
            await using var f = File.OpenRead(_ruta);
            return await JsonSerializer.DeserializeAsync<TiposCambio>(f, cancellationToken: ct);
        }
        catch (Exception ex) when (ex is JsonException or IOException)
        {
            log.LogWarning(ex, "No se pudo leer {Ruta}; se ignora.", _ruta);
            return null;
        }
    }

    public async Task GuardarAsync(TiposCambio tipos, CancellationToken ct = default)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_ruta)!);
        var temporal = _ruta + ".tmp";
        await File.WriteAllTextAsync(temporal, JsonSerializer.Serialize(tipos), ct);
        File.Move(temporal, _ruta, overwrite: true); // si se corta a la mitad, el archivo anterior sigue entero
    }
}
