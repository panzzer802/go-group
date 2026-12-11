namespace GoGroup.Api.Repositories.Interfaces;

/// <summary>Un lugar encontrado por nombre (RF-18).</summary>
public sealed record LugarEncontrado(string Nombre, string Direccion, decimal Latitud, decimal Longitud);

/// <summary>Buscador externo de lugares (geocodificación). Lanza una excepción si no responde.</summary>
public interface ILugaresExternos
{
    Task<IReadOnlyList<LugarEncontrado>> BuscarAsync(string texto, int maximo, CancellationToken ct = default);
}
