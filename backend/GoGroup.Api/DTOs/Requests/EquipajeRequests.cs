using System.ComponentModel.DataAnnotations;

namespace GoGroup.Api.DTOs.Requests;

/// <summary>Agregar o editar un artículo de la lista de equipaje (RF-22). Editar reemplaza los tres campos.</summary>
public sealed record ArticuloEquipajeRequest(
    [Required(ErrorMessage = "El nombre es obligatorio.")]
    [StringLength(80, MinimumLength = 1, ErrorMessage = "El nombre debe tener entre 1 y 80 caracteres.")]
    string Nombre,
    int? AsignadoAId,
    bool Empacado = false);
