namespace GoGroup.Api.Repositories.Interfaces;

/// <summary>Tokens de notificaciones de los dispositivos (tabla TokensPush).</summary>
public interface ITokenPushRepository
{
    /// <summary>Guarda el token para el usuario; si ya existía (de él o de otro), lo pasa a este usuario.</summary>
    Task GuardarAsync(int usuarioId, string token, DateTime ahora, CancellationToken ct = default);
    Task EliminarAsync(int usuarioId, string token, CancellationToken ct = default);
    /// <summary>Tokens de los integrantes del viaje; opcionalmente sin uno o solo de algunos.</summary>
    Task<IReadOnlyList<string>> ListarDeViajeAsync(int viajeId, int? excluirUsuarioId, IReadOnlyCollection<int>? soloUsuarios, CancellationToken ct = default);
    /// <summary>Borra tokens que Expo reporta como dados de baja (app desinstalada).</summary>
    Task EliminarTokensAsync(IReadOnlyCollection<string> tokens, CancellationToken ct = default);
}

/// <summary>Un mensaje para el servicio de push de Expo.</summary>
public sealed record MensajePush(string Para, string Titulo, string Cuerpo, IReadOnlyDictionary<string, string> Datos);

/// <summary>Servicio de push de Expo (externo). Regresa los tokens que ya no son válidos.</summary>
public interface IServicioPushExterno
{
    Task<IReadOnlyList<string>> EnviarAsync(IReadOnlyList<MensajePush> mensajes, CancellationToken ct = default);
}
