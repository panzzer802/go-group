using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>
/// Tipos de cambio del día (RF-21). Se descargan como máximo cada 12 horas y se guardan. Si la fuente
/// externa no responde (sin internet), se entrega el último guardado marcado como desactualizado; si
/// nunca se ha descargado, 503 con un mensaje claro. Es singleton: la caché es compartida.
/// </summary>
public sealed class MonedaService(ITiposCambioExternos externos, ITiposCambioGuardados guardados, TimeProvider reloj, ILogger<MonedaService> log) : IMonedaService
{
    public static readonly IReadOnlyList<string> Monedas = ["MXN", "USD", "EUR", "CAD", "GBP", "JPY"];
    public static readonly TimeSpan Vigencia = TimeSpan.FromHours(12);
    /// <summary>Tras una falla no se vuelve a intentar hasta pasado este tiempo (no hacer esperar a cada petición).</summary>
    public static readonly TimeSpan EsperaTrasFalla = TimeSpan.FromMinutes(5);

    private readonly SemaphoreSlim _candado = new(1, 1);
    private TiposCambio? _actual;
    private bool _archivoLeido;
    private DateTime? _ultimaFalla;

    public async Task<TiposCambioResponse> ObtenerAsync(CancellationToken ct = default)
    {
        await _candado.WaitAsync(ct); // varias peticiones a la vez descargan una sola vez
        try
        {
            var ahora = reloj.GetUtcNow().UtcDateTime;
            if (!_archivoLeido)
            {
                _actual = await guardados.LeerAsync(ct);
                _archivoLeido = true;
            }
            if (_actual is not null && ahora - _actual.DescargadoEn < Vigencia)
                return ARespuesta(_actual, desactualizado: false);

            if (_ultimaFalla is null || ahora - _ultimaFalla >= EsperaTrasFalla)
            {
                try
                {
                    var nuevos = await externos.DescargarAsync(Monedas, ct);
                    _actual = nuevos;
                    _ultimaFalla = null;
                    await guardados.GuardarAsync(nuevos, ct);
                    return ARespuesta(nuevos, desactualizado: false);
                }
                catch (Exception ex) when (ex is not OperationCanceledException || !ct.IsCancellationRequested)
                {
                    log.LogWarning(ex, "No se pudieron descargar los tipos de cambio.");
                    _ultimaFalla = ahora;
                }
            }

            return _actual is not null
                ? ARespuesta(_actual, desactualizado: true)
                : throw new ServicioNoDisponibleException(CodigosError.TiposCambioNoDisponibles,
                    "Todavía no hay tipos de cambio guardados y no se pudo consultar el del día. Conéctate a internet e inténtalo de nuevo.");
        }
        finally
        {
            _candado.Release();
        }
    }

    private static TiposCambioResponse ARespuesta(TiposCambio t, bool desactualizado) =>
        new("MXN", t.Fecha, t.DescargadoEn, desactualizado,
            Monedas.Where(t.Tasas.ContainsKey).ToDictionary(m => m, m => t.Tasas[m]));
}
