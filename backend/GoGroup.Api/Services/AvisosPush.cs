using System.Threading.Channels;
using GoGroup.Api.Repositories;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;
using Microsoft.Extensions.Options;

namespace GoGroup.Api.Services;

/// <summary>
/// Un aviso para los integrantes de un viaje (RF-19). Excluir: quien hizo la acción no se avisa a sí
/// mismo. Solo: únicamente a esos usuarios (por ejemplo, a quien aportó).
/// </summary>
public sealed record AvisoPush(int ViajeId, string Titulo, string Cuerpo, IReadOnlyDictionary<string, string> Datos,
    int? Excluir = null, IReadOnlyCollection<int>? Solo = null);

/// <summary>
/// Fila de avisos en memoria. Encolar nunca espera ni lanza excepción: la petición que generó el aviso
/// (registrar un gasto, por ejemplo) responde igual aunque el envío falle o tarde.
/// </summary>
public sealed class FilaAvisosPush : IAvisosPush
{
    // Si se llena (muchísimos avisos sin enviar), se descarta el más viejo en vez de bloquear.
    private readonly Channel<AvisoPush> _fila = Channel.CreateBounded<AvisoPush>(
        new BoundedChannelOptions(1000) { FullMode = BoundedChannelFullMode.DropOldest, SingleReader = true });

    public void Encolar(AvisoPush aviso) => _fila.Writer.TryWrite(aviso);

    public ChannelReader<AvisoPush> Lector => _fila.Reader;
}

/// <summary>
/// Envía en segundo plano los avisos de la fila con el servicio de push de Expo. Cualquier error se
/// registra en el log y se sigue con el siguiente aviso. Borra los tokens de apps desinstaladas.
/// </summary>
public sealed class EnviadorPush(FilaAvisosPush fila, IServiceScopeFactory alcances, IOptions<PushSettings> ajustes, ILogger<EnviadorPush> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken detener)
    {
        await foreach (var aviso in fila.Lector.ReadAllAsync(detener))
        {
            if (!ajustes.Value.Habilitado) continue;
            try
            {
                await EnviarAsync(aviso, detener);
            }
            catch (OperationCanceledException) when (detener.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                log.LogWarning("No se pudo enviar el aviso push del viaje {Viaje}: {Error}", aviso.ViajeId, ex.Message);
            }
        }
    }

    public async Task EnviarAsync(AvisoPush aviso, CancellationToken ct)
    {
        using var alcance = alcances.CreateScope();
        var tokens = alcance.ServiceProvider.GetRequiredService<ITokenPushRepository>();
        var externo = alcance.ServiceProvider.GetRequiredService<IServicioPushExterno>();

        var destinos = await tokens.ListarDeViajeAsync(aviso.ViajeId, aviso.Excluir, aviso.Solo, ct);
        if (destinos.Count == 0) return;

        var invalidos = await externo.EnviarAsync(destinos.Select(t => new MensajePush(t, aviso.Titulo, aviso.Cuerpo, aviso.Datos)).ToList(), ct);
        if (invalidos.Count > 0) await tokens.EliminarTokensAsync(invalidos, ct);
        log.LogInformation("Aviso push del viaje {Viaje} enviado a {Total} dispositivos ({Invalidos} dados de baja).", aviso.ViajeId, destinos.Count, invalidos.Count);
    }
}
