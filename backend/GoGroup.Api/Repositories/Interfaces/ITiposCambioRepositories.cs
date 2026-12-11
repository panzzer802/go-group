namespace GoGroup.Api.Repositories.Interfaces;

/// <summary>Tipos de cambio de un día: cuántas unidades de cada moneda vale 1 peso (MXN).</summary>
public sealed record TiposCambio(DateOnly Fecha, DateTime DescargadoEn, IReadOnlyDictionary<string, decimal> Tasas);

/// <summary>Fuente externa de los tipos de cambio (RF-21). Lanza una excepción si no responde.</summary>
public interface ITiposCambioExternos
{
    Task<TiposCambio> DescargarAsync(IReadOnlyCollection<string> monedas, CancellationToken ct = default);
}

/// <summary>Último tipo de cambio descargado, guardado para cuando no haya internet.</summary>
public interface ITiposCambioGuardados
{
    Task<TiposCambio?> LeerAsync(CancellationToken ct = default);
    Task GuardarAsync(TiposCambio tipos, CancellationToken ct = default);
}
