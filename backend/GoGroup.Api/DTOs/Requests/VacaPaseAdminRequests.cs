using System.ComponentModel.DataAnnotations;

namespace GoGroup.Api.DTOs.Requests;

/// <summary>Archivo subido, ya separado de ASP.NET (el Service no conoce IFormFile).</summary>
public sealed record ArchivoSubido(Stream Contenido, long Tamano);

/// <summary>Lanzar un pase de lista (RF-13). El mensaje es opcional.</summary>
public sealed record LanzarPaseRequest(
    [StringLength(120, ErrorMessage = "El mensaje admite como máximo 120 caracteres.")]
    string? Mensaje);

/// <summary>Activar o desactivar una cuenta (RF-15).</summary>
public sealed record CambiarEstadoUsuarioRequest([Required(ErrorMessage = "Indica si la cuenta queda activa.")] bool? Activo);

public sealed record ActividadPlantillaRequest(
    [Range(1, 30, ErrorMessage = "El día debe estar entre 1 y 30.")]
    int Dia,
    TimeOnly? Hora,
    [Required(ErrorMessage = "El título de la actividad es obligatorio.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "El título de la actividad debe tener entre 2 y 100 caracteres.")]
    string Titulo,
    [Range(0, 99_999_999.99, ErrorMessage = "El costo no puede ser negativo.")]
    decimal? CostoEstimado);

/// <summary>Crear o editar una plantilla del catálogo (RF-15). Las actividades se reemplazan completas.</summary>
public sealed record PlantillaRequest(
    [Required(ErrorMessage = "El título es obligatorio.")]
    [StringLength(100, MinimumLength = 3, ErrorMessage = "El título debe tener entre 3 y 100 caracteres.")]
    string Titulo,
    [Required(ErrorMessage = "El destino es obligatorio.")]
    [StringLength(120, MinimumLength = 2, ErrorMessage = "El destino debe tener entre 2 y 120 caracteres.")]
    string Destino,
    [Range(1, 30, ErrorMessage = "La duración debe estar entre 1 y 30 días.")]
    int DuracionDias,
    [Range(1, 8, ErrorMessage = "El mínimo de personas debe estar entre 1 y 8.")]
    int PersonasMin,
    [Range(1, 8, ErrorMessage = "El máximo de personas debe estar entre 1 y 8.")]
    int PersonasMax,
    [Range(0, 99_999_999.99, ErrorMessage = "El costo no puede ser negativo.")]
    decimal CostoEstimadoPorPersona,
    [StringLength(1000, ErrorMessage = "La descripción admite como máximo 1000 caracteres.")]
    string? Descripcion,
    [StringLength(300, ErrorMessage = "La URL de la imagen admite como máximo 300 caracteres.")]
    string? ImagenUrl,
    bool Activa,
    IReadOnlyList<ActividadPlantillaRequest>? Actividades);
