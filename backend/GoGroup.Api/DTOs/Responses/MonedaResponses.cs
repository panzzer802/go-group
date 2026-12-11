namespace GoGroup.Api.DTOs.Responses;

/// <summary>
/// Tipos de cambio (RF-21). Tasas: cuánto vale 1 MXN en cada moneda (MXN = 1). Para convertir de A a B:
/// monto × Tasas[B] ÷ Tasas[A]. Desactualizado = true cuando no se pudo consultar el del día y se
/// entrega el último guardado (ActualizadoEn dice cuándo se descargó).
/// </summary>
public sealed record TiposCambioResponse(
    string Base,
    DateOnly Fecha,
    DateTime ActualizadoEn,
    bool Desactualizado,
    IReadOnlyDictionary<string, decimal> Tasas);
