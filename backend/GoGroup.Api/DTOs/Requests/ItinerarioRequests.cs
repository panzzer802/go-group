using System.ComponentModel.DataAnnotations;

namespace GoGroup.Api.DTOs.Requests;

/// <summary>Crear o editar una actividad del itinerario (RF-07).</summary>
public sealed record ActividadRequest(
    [Required(ErrorMessage = "El título es obligatorio.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "El título debe tener entre 2 y 100 caracteres.")]
    string Titulo,
    [StringLength(500, ErrorMessage = "La descripción admite como máximo 500 caracteres.")]
    string? Descripcion,
    [Required(ErrorMessage = "La fecha es obligatoria.")]
    DateOnly? Fecha,
    TimeOnly? HoraInicio,
    [StringLength(150, ErrorMessage = "El lugar admite como máximo 150 caracteres.")]
    string? Lugar,
    [Range(0, 99_999_999.99, ErrorMessage = "El costo estimado no puede ser negativo.")]
    decimal? CostoEstimado,
    [Range(-90, 90, ErrorMessage = "La latitud debe estar entre -90 y 90.")]
    decimal? Latitud = null,
    [Range(-180, 180, ErrorMessage = "La longitud debe estar entre -180 y 180.")]
    decimal? Longitud = null);

/// <summary>Crear una nota ligada a una actividad o a un día del viaje (RF-08).</summary>
public sealed record NotaRequest(
    [Required(ErrorMessage = "El contenido es obligatorio.")]
    [StringLength(500, MinimumLength = 1, ErrorMessage = "La nota debe tener entre 1 y 500 caracteres.")]
    string Contenido,
    int? ActividadId,
    DateOnly? Fecha);
