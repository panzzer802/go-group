using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;
using Microsoft.Extensions.Options;

namespace GoGroup.Api.Services;

/// <summary>
/// Límite de uso de la IA: Anthropic:UsosPorDia (5) por usuario, por función y por día (hora del
/// servidor). Solo cuentan las generaciones que salieron bien.
/// </summary>
public sealed class UsosIAService(IUsoIARepository usos, IModeloIA modelo, IOptions<AnthropicSettings> ajustes, TimeProvider reloj) : IUsosIAService
{
    private int Limite => Math.Max(0, ajustes.Value.UsosPorDia);

    public async Task<UsosIAResponse> ConsultarAsync(int usuarioId, CancellationToken ct = default)
    {
        var desde = InicioDelDiaUtc();
        var itinerario = await usos.ContarDesdeAsync(usuarioId, FuncionIA.Itinerario, desde, ct);
        var asistente = await usos.ContarDesdeAsync(usuarioId, FuncionIA.Asistente, desde, ct);
        return new UsosIAResponse(modelo.Configurado, Limite, Math.Max(0, Limite - itinerario), Math.Max(0, Limite - asistente));
    }

    public async Task<UsoIA> ApartarAsync(int usuarioId, FuncionIA funcion, CancellationToken ct = default)
    {
        if (!modelo.Configurado)
            throw new ServicioNoDisponibleException(CodigosError.IANoConfigurada,
                "Las funciones con IA no están disponibles en este servidor: falta configurar la clave del servicio (Anthropic:ApiKey).");

        if (await usos.ContarDesdeAsync(usuarioId, funcion, InicioDelDiaUtc(), ct) >= Limite)
            throw LimiteAlcanzado(funcion);

        var uso = new UsoIA { UsuarioId = usuarioId, Funcion = funcion, Fecha = reloj.GetUtcNow().UtcDateTime, Modelo = ajustes.Value.Model };
        await usos.AgregarAsync(uso, ct);

        // Si otra petición apartó al mismo tiempo y entre las dos pasan el límite, esta se devuelve.
        if (await usos.ContarDesdeAsync(usuarioId, funcion, InicioDelDiaUtc(), ct) > Limite)
        {
            await usos.EliminarAsync(uso, CancellationToken.None);
            throw LimiteAlcanzado(funcion);
        }
        return uso;
    }

    public async Task<int> ConfirmarAsync(UsoIA uso, IReadOnlyCollection<RespuestaModeloIA> respuestas, CancellationToken ct = default)
    {
        uso.TokensEntrada = respuestas.Sum(r => r.TokensEntrada);
        uso.TokensSalida = respuestas.Sum(r => r.TokensSalida);
        if (respuestas.LastOrDefault() is { } ultima) uso.Modelo = ultima.Modelo.Length > 60 ? ultima.Modelo[..60] : ultima.Modelo;
        await usos.GuardarCambiosAsync(CancellationToken.None);
        var usados = await usos.ContarDesdeAsync(uso.UsuarioId, uso.Funcion, InicioDelDiaUtc(), ct);
        return Math.Max(0, Limite - usados);
    }

    public Task LiberarAsync(UsoIA uso) => usos.EliminarAsync(uso, CancellationToken.None);

    /// <summary>Medianoche de hoy en la zona horaria del servidor, expresada en UTC.</summary>
    private DateTime InicioDelDiaUtc()
    {
        var ahora = reloj.GetLocalNow();
        return new DateTimeOffset(ahora.Date, ahora.Offset).UtcDateTime;
    }

    private LimiteExcedidoException LimiteAlcanzado(FuncionIA funcion) =>
        new(CodigosError.LimiteIAAlcanzado, funcion == FuncionIA.Itinerario
            ? $"Ya usaste las {Limite} propuestas con IA de hoy. Vuelve a intentarlo mañana."
            : $"Ya usaste las {Limite} preguntas al asistente de hoy. Vuelve a intentarlo mañana.");
}
