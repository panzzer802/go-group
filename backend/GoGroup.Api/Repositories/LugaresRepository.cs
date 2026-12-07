using System.Globalization;
using System.Net.Http.Json;
using GoGroup.Api.Repositories.Interfaces;

namespace GoGroup.Api.Repositories;

/// <summary>Configuración de RF-18 (sección "Lugares" de appsettings).</summary>
public sealed class LugaresSettings
{
    public const string Seccion = "Lugares";

    /// <summary>Nominatim de OpenStreetMap: gratis, sin clave, máximo 1 petición por segundo.</summary>
    public string UrlBase { get; set; } = "https://nominatim.openstreetmap.org/";

    /// <summary>Nominatim exige identificar la aplicación con el User-Agent.</summary>
    public string AgenteUsuario { get; set; } = "GO-GROUP/1.0 (app escolar)";
}

/// <summary>Busca lugares por nombre en Nominatim: GET search?q=…&amp;format=jsonv2.</summary>
public sealed class NominatimRepository(HttpClient http) : ILugaresExternos
{
    private sealed record Resultado(string Lat, string Lon, string? Name, string Display_name);

    public async Task<IReadOnlyList<LugarEncontrado>> BuscarAsync(string texto, int maximo, CancellationToken ct = default)
    {
        var url = $"search?q={Uri.EscapeDataString(texto)}&format=jsonv2&limit={maximo}&accept-language=es";
        var lista = await http.GetFromJsonAsync<List<Resultado>>(url, ct) ?? [];
        return lista
            .Select(r => (r, lat: Numero(r.Lat), lon: Numero(r.Lon)))
            .Where(x => x.lat is >= -90 and <= 90 && x.lon is >= -180 and <= 180)
            .Select(x =>
            {
                var direccion = x.r.Display_name;
                var nombre = string.IsNullOrWhiteSpace(x.r.Name) ? direccion.Split(',')[0].Trim() : x.r.Name.Trim();
                return new LugarEncontrado(nombre, direccion, Math.Round(x.lat!.Value, 6), Math.Round(x.lon!.Value, 6));
            })
            .ToList();
    }

    private static decimal? Numero(string s) =>
        decimal.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out var d) ? d : null;
}
