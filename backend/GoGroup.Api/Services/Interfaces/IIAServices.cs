using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Api.Repositories.Interfaces;

namespace GoGroup.Api.Services.Interfaces;

/// <summary>Límite diario de las funciones con IA (RF-23 y RF-24).</summary>
public interface IUsosIAService
{
    Task<UsosIAResponse> ConsultarAsync(int usuarioId, CancellationToken ct = default);

    /// <summary>
    /// Aparta un uso antes de llamar a la IA: 503 si no hay clave, 429 si ya usó los del día.
    /// Apartarlo antes evita que varias peticiones al mismo tiempo pasen el límite.
    /// </summary>
    Task<UsoIA> ApartarAsync(int usuarioId, FuncionIA funcion, CancellationToken ct = default);

    /// <summary>La generación salió bien: guarda los tokens y regresa cuántos usos quedan hoy.</summary>
    Task<int> ConfirmarAsync(UsoIA uso, IReadOnlyCollection<RespuestaModeloIA> respuestas, CancellationToken ct = default);

    /// <summary>La generación falló: el uso no se descuenta.</summary>
    Task LiberarAsync(UsoIA uso);
}

public interface IAsistenteIAService
{
    Task<RespuestaAsistenteResponse> PreguntarAsync(int viajeId, int usuarioId, AsistenteIARequest req, CancellationToken ct = default);
}

public interface IItinerarioIAService
{
    Task<PropuestaItinerarioResponse> ProponerAsync(int viajeId, int usuarioId, ItinerarioIARequest req, CancellationToken ct = default);
}
