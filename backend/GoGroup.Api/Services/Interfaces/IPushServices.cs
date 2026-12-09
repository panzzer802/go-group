using GoGroup.Api.Services;

namespace GoGroup.Api.Services.Interfaces;

/// <summary>Avisos push a los integrantes de un viaje (RF-19). Encolar no bloquea ni lanza excepción.</summary>
public interface IAvisosPush
{
    void Encolar(AvisoPush aviso);
}

public interface IPushService
{
    Task RegistrarAsync(int usuarioId, string? token, CancellationToken ct = default);
    Task QuitarAsync(int usuarioId, string? token, CancellationToken ct = default);
}
