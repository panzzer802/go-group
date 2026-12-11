using System.ComponentModel.DataAnnotations;
using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs.Requests;

/// <summary>Crear un viaje a partir de una plantilla del catálogo (RF-14).</summary>
public sealed record UsarPlantillaRequest(
    // Opcional: si no se envía, se usa el título de la plantilla.
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 80 caracteres.")]
    string? Nombre,
    [Required(ErrorMessage = "El tipo es obligatorio (Individual o Grupal).")]
    TipoViaje? Tipo,
    [Required(ErrorMessage = "La fecha de inicio es obligatoria.")]
    DateOnly? FechaInicio,
    [Range(1, 8, ErrorMessage = "El número de personas debe estar entre 1 y 8.")]
    byte? NumeroPersonas = null);

/// <summary>Crear una votación con sus opciones (RF-12).</summary>
public sealed record CrearVotacionRequest(
    [Required(ErrorMessage = "Escribe la pregunta.")]
    [StringLength(150, MinimumLength = 3, ErrorMessage = "La pregunta debe tener entre 3 y 150 caracteres.")]
    string Pregunta,
    [Required(ErrorMessage = "Agrega las opciones.")]
    IReadOnlyList<string>? Opciones);

public sealed record VotarRequest([Required(ErrorMessage = "Elige una opción.")] int? OpcionId);
