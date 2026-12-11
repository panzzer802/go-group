using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>
/// Catálogo de viajes recomendados (RF-14). Cualquier usuario con sesión lo consulta; solo se
/// muestran las plantillas activas. "Usar" crea un viaje propio con las fechas y las actividades
/// de la plantilla, y quien lo usa queda como organizador.
/// </summary>
public sealed class CatalogoService(ICatalogoRepository catalogo, IViajeService viajes) : ICatalogoService
{
    public async Task<IReadOnlyList<PlantillaResumenResponse>> ListarAsync(int? personas, int? diasMin, int? diasMax, CancellationToken ct = default)
    {
        if (personas is < 1 or > 8)
            throw new ValidacionException(CodigosError.Validacion, "El número de personas debe estar entre 1 y 8.");
        if (diasMin is < 1 || diasMax is < 1 || diasMin > diasMax)
            throw new ValidacionException(CodigosError.Validacion, "El rango de días no es válido.");

        var lista = await catalogo.ListarAsync(personas, diasMin, diasMax, ct);
        return lista.Select(p => new PlantillaResumenResponse(p.Id, p.Titulo, p.Destino, p.DuracionDias, p.PersonasMin, p.PersonasMax,
            p.CostoEstimadoPorPersona, p.ImagenUrl, p.Actividades.Count, p.Clima, p.Categoria)).ToList();
    }

    public async Task<PlantillaDetalleResponse> ObtenerAsync(int id, CancellationToken ct = default) =>
        ADetalle(await ObtenerActivaAsync(id, ct));

    public async Task<ViajeDetalleResponse> UsarAsync(int plantillaId, int usuarioId, UsarPlantillaRequest req, CancellationToken ct = default)
    {
        var p = await ObtenerActivaAsync(plantillaId, ct);
        var inicio = req.FechaInicio!.Value;
        if (inicio > ViajeService.FechaMaxima)
            throw new ValidacionException(CodigosError.FechasInvalidas, "Revisa el año de la fecha de salida.");
        var nombre = string.IsNullOrWhiteSpace(req.Nombre) ? p.Titulo : req.Nombre.Trim();
        if (nombre.Length > 80) nombre = nombre[..80];

        var crear = new CrearViajeRequest(nombre, p.Destino, req.Tipo, inicio, inicio.AddDays(p.DuracionDias - 1), p.CostoEstimadoPorPersona,
            req.NumeroPersonas ?? p.PersonasMin);
        return await viajes.CrearDesdePlantillaAsync(usuarioId, crear, p, ct);
    }

    /// <summary>Una plantilla desactivada por el administrador se trata como inexistente (404).</summary>
    private async Task<PlantillaCatalogo> ObtenerActivaAsync(int id, CancellationToken ct)
    {
        var p = await catalogo.ObtenerAsync(id, ct);
        if (p is null || !p.Activa)
            throw new NoEncontradoException(CodigosError.PlantillaNoEncontrada, "Esa plantilla no existe o ya no está disponible.");
        return p;
    }

    internal static PlantillaDetalleResponse ADetalle(PlantillaCatalogo p) =>
        new(p.Id, p.Titulo, p.Destino, p.DuracionDias, p.PersonasMin, p.PersonasMax, p.CostoEstimadoPorPersona, p.Descripcion, p.ImagenUrl, p.Activa,
            p.Actividades.OrderBy(a => a.Dia).ThenBy(a => a.Hora)
                .Select(a => new ActividadPlantillaResponse(a.Id, a.Dia, a.Hora, a.Titulo, a.CostoEstimado)).ToList(), p.Clima, p.Categoria);
}
