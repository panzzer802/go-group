using System.Collections.Concurrent;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>
/// Buscador de lugares para ubicar actividades (RF-18). Reglas de uso de Nominatim: como máximo
/// 1 petición por segundo para todo el servidor (se forman en fila) y caché de los resultados
/// (7 días) para no repetir búsquedas. Es singleton: la caché y la fila son compartidas.
/// </summary>
public sealed class LugarService(ILugaresExternos externos, TimeProvider reloj, ILogger<LugarService> log) : ILugarService
{
    public const int MaxResultados = 5;
    public const int MinCaracteres = 3, MaxCaracteres = 100;
    public static readonly TimeSpan Intervalo = TimeSpan.FromSeconds(1);
    public static readonly TimeSpan VigenciaCache = TimeSpan.FromDays(7);
    private const int MaxEntradasCache = 1000;

    private readonly ConcurrentDictionary<string, (DateTime Guardado, IReadOnlyList<LugarResponse> Lugares)> _cache = new();
    private readonly SemaphoreSlim _fila = new(1, 1);
    private DateTime _ultimaPeticion = DateTime.MinValue;

    public async Task<IReadOnlyList<LugarResponse>> BuscarAsync(string? texto, string? cerca, CancellationToken ct = default)
    {
        var q = (texto ?? string.Empty).Trim();
        if (q.Length < MinCaracteres || q.Length > MaxCaracteres)
            throw new ValidacionException(CodigosError.Validacion, $"Escribe entre {MinCaracteres} y {MaxCaracteres} caracteres para buscar un lugar.");
        var destino = string.IsNullOrWhiteSpace(cerca) ? null : cerca.Trim()[..Math.Min(cerca.Trim().Length, MaxCaracteres)];

        var clave = $"{q}|{destino}".ToLowerInvariant();
        if (_cache.TryGetValue(clave, out var guardado) && reloj.GetUtcNow().UtcDateTime - guardado.Guardado < VigenciaCache)
            return guardado.Lugares;

        try
        {
            // Primero cerca del destino del viaje ("Faro, Mazatlán, Sinaloa"); si no hay nada, en cualquier parte.
            var lista = destino is null ? [] : await ConsultarAsync($"{q}, {destino}", ct);
            if (lista.Count == 0) lista = await ConsultarAsync(q, ct);

            var lugares = lista.Select(l => new LugarResponse(l.Nombre, l.Direccion, l.Latitud, l.Longitud)).ToList();
            if (_cache.Count >= MaxEntradasCache) _cache.Clear(); // límite simple de memoria
            _cache[clave] = (reloj.GetUtcNow().UtcDateTime, lugares);
            return lugares;
        }
        catch (Exception ex) when (ex is not OperationCanceledException || !ct.IsCancellationRequested)
        {
            log.LogWarning(ex, "No se pudo buscar el lugar en Nominatim.");
            throw new ServicioNoDisponibleException(CodigosError.LugaresNoDisponibles,
                "No se pudo buscar el lugar en este momento. Revisa la conexión o toca el mapa para elegir el punto.");
        }
    }

    public async Task<LugarResponse?> UbicarAsync(string lugar, string destino, CancellationToken ct = default)
    {
        var q = $"{lugar.Trim()}, {destino.Trim()}";
        if (q.Length > MaxCaracteres * 2) return null;
        var clave = $"ubicar|{q}".ToLowerInvariant();
        if (_cache.TryGetValue(clave, out var guardado) && reloj.GetUtcNow().UtcDateTime - guardado.Guardado < VigenciaCache)
            return guardado.Lugares.FirstOrDefault();
        try
        {
            var lista = await ConsultarAsync(q, ct);
            var lugares = lista.Take(1).Select(l => new LugarResponse(l.Nombre, l.Direccion, l.Latitud, l.Longitud)).ToList();
            if (_cache.Count >= MaxEntradasCache) _cache.Clear();
            _cache[clave] = (reloj.GetUtcNow().UtcDateTime, lugares);
            return lugares.FirstOrDefault();
        }
        // El tiempo límite de HttpClient también llega como OperationCanceledException: solo se propaga
        // la cancelación de quien llama (por ejemplo, el tiempo total para ubicar la propuesta).
        catch (Exception ex) when (!ct.IsCancellationRequested)
        {
            log.LogInformation("No se pudo ubicar \"{Lugar}\" en Nominatim: {Error}", q, ex.Message);
            return null;
        }
    }

    /// <summary>Una petición a la vez y con al menos 1 segundo entre ellas.</summary>
    private async Task<IReadOnlyList<LugarEncontrado>> ConsultarAsync(string texto, CancellationToken ct)
    {
        await _fila.WaitAsync(ct);
        try
        {
            var espera = _ultimaPeticion + Intervalo - reloj.GetUtcNow().UtcDateTime;
            if (espera > TimeSpan.Zero) await Task.Delay(espera, reloj, ct);
            try
            {
                return await externos.BuscarAsync(texto, MaxResultados, ct);
            }
            finally
            {
                _ultimaPeticion = reloj.GetUtcNow().UtcDateTime;
            }
        }
        finally
        {
            _fila.Release();
        }
    }
}
