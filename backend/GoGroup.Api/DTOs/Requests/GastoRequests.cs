using System.ComponentModel.DataAnnotations;
using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs.Requests;

/// <summary>
/// Registrar o editar un gasto (RF-09). El monto se divide en partes iguales entre los
/// participantes elegidos (gastos opcionales: solo pagan quienes participaron).
/// </summary>
public sealed record GastoRequest(
    [Required(ErrorMessage = "El concepto es obligatorio.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "El concepto debe tener entre 2 y 100 caracteres.")]
    string Concepto,
    [Required(ErrorMessage = "El monto es obligatorio.")]
    [Range(0.01, 99_999_999.99, ErrorMessage = "El monto debe ser mayor que cero.")]
    decimal? Monto,
    [Required(ErrorMessage = "La categoría es obligatoria.")]
    CategoriaGasto? Categoria,
    [Required(ErrorMessage = "Indica quién pagó.")]
    int? PagadoPorId,
    [Required(ErrorMessage = "Elige al menos un participante.")]
    IReadOnlyList<int>? ParticipantesIds,
    // Opcional: si no se envía, se usa la fecha y hora actuales.
    DateTime? Fecha);

/// <summary>Registrar un pago entre integrantes para saldar una deuda (RF-10, "Marcar como pagado").</summary>
public sealed record LiquidacionRequest(
    [Required(ErrorMessage = "Indica quién pagó.")]
    int? DeUsuarioId,
    [Required(ErrorMessage = "Indica a quién se le pagó.")]
    int? AUsuarioId,
    [Required(ErrorMessage = "El monto es obligatorio.")]
    [Range(0.01, 99_999_999.99, ErrorMessage = "El monto debe ser mayor que cero.")]
    decimal? Monto);
