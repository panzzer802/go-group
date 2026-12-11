using System.ComponentModel.DataAnnotations;
using GoGroup.Api.Models.Enums;

namespace GoGroup.Api.DTOs.Requests;

public sealed record CrearViajeRequest(
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 80 caracteres.")]
    string Nombre,
    [Required(ErrorMessage = "El destino es obligatorio.")]
    [StringLength(120, MinimumLength = 2, ErrorMessage = "El destino debe tener entre 2 y 120 caracteres.")]
    string Destino,
    [Required(ErrorMessage = "El tipo es obligatorio (Individual o Grupal).")]
    TipoViaje? Tipo,
    [Required(ErrorMessage = "La fecha de inicio es obligatoria.")]
    DateOnly? FechaInicio,
    [Required(ErrorMessage = "La fecha de fin es obligatoria.")]
    DateOnly? FechaFin,
    decimal? PresupuestoPorPersona,
    // Opcional: personas que viajan (1 a 8). Sin valor: 1; en un viaje individual siempre es 1.
    [Range(1, 8, ErrorMessage = "El número de personas debe estar entre 1 y 8.")]
    byte? NumeroPersonas = null);

/// <summary>Al editar no se cambia el tipo de viaje.</summary>
public sealed record EditarViajeRequest(
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(80, MinimumLength = 2, ErrorMessage = "El nombre debe tener entre 2 y 80 caracteres.")]
    string Nombre,
    [Required(ErrorMessage = "El destino es obligatorio.")]
    [StringLength(120, MinimumLength = 2, ErrorMessage = "El destino debe tener entre 2 y 120 caracteres.")]
    string Destino,
    [Required(ErrorMessage = "La fecha de inicio es obligatoria.")]
    DateOnly? FechaInicio,
    [Required(ErrorMessage = "La fecha de fin es obligatoria.")]
    DateOnly? FechaFin,
    decimal? PresupuestoPorPersona,
    // Opcional: sin valor se conserva el número de personas actual.
    [Range(1, 8, ErrorMessage = "El número de personas debe estar entre 1 y 8.")]
    byte? NumeroPersonas = null);

/// <summary>RF-06: a quién se le pasa el rol de organizador.</summary>
public sealed record TransferirOrganizadorRequest(
    [Required(ErrorMessage = "Elige al nuevo organizador.")] int? UsuarioId);

public sealed record UnirseViajeRequest(
    [Required(ErrorMessage = "Escribe el código de invitación.")] string Codigo);
