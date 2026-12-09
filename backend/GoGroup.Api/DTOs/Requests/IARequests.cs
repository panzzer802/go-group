using System.ComponentModel.DataAnnotations;
using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs.Requests;

/// <summary>
/// Pedir una propuesta de itinerario con IA (RF-23). Todo es opcional: el destino, las fechas, el
/// presupuesto y el número de personas salen del viaje. Desde: primer día a planear (por defecto, el
/// inicio del viaje); se proponen como máximo 7 días.
/// </summary>
public sealed record ItinerarioIARequest(
    [MaxLength(6, ErrorMessage = "Elige como máximo 6 intereses.")]
    IReadOnlyList<InteresViaje>? Intereses = null,
    RitmoViaje? Ritmo = null,
    [StringLength(200, ErrorMessage = "El comentario admite como máximo 200 caracteres.")]
    string? Comentario = null,
    DateOnly? Desde = null);

/// <summary>Pregunta al asistente del viaje (RF-24). Cada pregunta es independiente (no es un chat).</summary>
public sealed record AsistenteIARequest(
    [Required(ErrorMessage = "Escribe tu pregunta.")]
    [StringLength(300, MinimumLength = 3, ErrorMessage = "La pregunta debe tener entre 3 y 300 caracteres.")]
    string Pregunta);
