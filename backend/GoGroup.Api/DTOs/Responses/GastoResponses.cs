using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs.Responses;

public sealed record ParticipanteGastoResponse(int UsuarioId, string Nombre, decimal MontoAsignado);

public sealed record GastoResponse(
    int Id,
    int ViajeId,
    string Concepto,
    decimal Monto,
    CategoriaGasto Categoria,
    DateTime Fecha,
    int PagadoPorId,
    string PagadoPorNombre,
    IReadOnlyList<ParticipanteGastoResponse> Participantes);

/// <summary>Saldo de un integrante: lo que pagó menos lo que le corresponde (positivo = le deben).</summary>
public sealed record SaldoResponse(
    int UsuarioId,
    string Nombre,
    string? AvatarAnimal,
    string? FotoUrl,
    bool EsIntegrante,
    decimal Pagado,
    decimal Corresponde,
    decimal Saldo);

/// <summary>Transferencia sugerida por el algoritmo de liquidación: "De le paga a A".</summary>
public sealed record TransferenciaResponse(int DeUsuarioId, string DeNombre, int AUsuarioId, string ANombre, decimal Monto);

public sealed record LiquidacionResponse(int Id, int DeUsuarioId, string DeNombre, int AUsuarioId, string ANombre, decimal Monto, DateTime Fecha);

public sealed record BalanceResponse(
    decimal TotalGastado,
    // Total gastado entre el número de integrantes actuales.
    decimal PromedioPorPersona,
    int TotalGastos,
    IReadOnlyList<SaldoResponse> Saldos,
    IReadOnlyList<TransferenciaResponse> Transferencias,
    IReadOnlyList<LiquidacionResponse> Pagos);
