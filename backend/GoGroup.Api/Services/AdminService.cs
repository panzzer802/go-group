using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Repositories.Interfaces;
using GoGroup.Api.Services.Interfaces;

namespace GoGroup.Api.Services;

/// <summary>
/// Panel de administración (RF-15). El acceso por rol lo revisa [Authorize(Roles = "Admin")] en
/// los controllers; aquí viven las reglas: un administrador no puede desactivarse a sí mismo
/// (400) y una plantilla debe ser coherente (personas, días de las actividades) (400).
/// </summary>
public sealed class AdminService(IAdminRepository admin) : IAdminService
{
    public const int MaximoUsuarios = 200;

    public async Task<IReadOnlyList<UsuarioAdminResponse>> BuscarUsuariosAsync(string? texto, CancellationToken ct = default)
    {
        var limpio = string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();
        var lista = await admin.BuscarUsuariosAsync(limpio, MaximoUsuarios, ct);
        return lista.Select(ARespuesta).ToList();
    }

    public async Task<UsuarioAdminResponse> CambiarEstadoAsync(int adminId, int usuarioId, bool activo, CancellationToken ct = default)
    {
        if (adminId == usuarioId && !activo)
            throw new ValidacionException(CodigosError.NoPuedeDesactivarse, "No puedes desactivar tu propia cuenta.");
        var usuario = await admin.ObtenerUsuarioAsync(usuarioId, ct)
                      ?? throw new NoEncontradoException(CodigosError.UsuarioNoEncontrado, "El usuario no existe.");
        usuario.Activo = activo;
        await admin.GuardarCambiosAsync(ct);
        return ARespuesta(usuario);
    }

    public async Task<IReadOnlyList<PlantillaDetalleResponse>> ListarPlantillasAsync(CancellationToken ct = default) =>
        (await admin.ListarPlantillasAsync(ct)).Select(CatalogoService.ADetalle).ToList();

    public async Task<PlantillaDetalleResponse> CrearPlantillaAsync(PlantillaRequest req, CancellationToken ct = default)
    {
        Validar(req);
        var p = new PlantillaCatalogo();
        Aplicar(p, req);
        await admin.AgregarPlantillaAsync(p, ct);
        return CatalogoService.ADetalle(p);
    }

    public async Task<PlantillaDetalleResponse> EditarPlantillaAsync(int id, PlantillaRequest req, CancellationToken ct = default)
    {
        Validar(req);
        var p = await admin.ObtenerPlantillaAsync(id, ct) ?? throw PlantillaNoEncontrada();
        Aplicar(p, req);
        await admin.GuardarCambiosAsync(ct);
        return CatalogoService.ADetalle(p);
    }

    public async Task EliminarPlantillaAsync(int id, CancellationToken ct = default)
    {
        var p = await admin.ObtenerPlantillaAsync(id, ct) ?? throw PlantillaNoEncontrada();
        await admin.EliminarPlantillaAsync(p, ct);
    }

    // ---------- Auxiliares ----------

    private static void Validar(PlantillaRequest req)
    {
        if (req.PersonasMax < req.PersonasMin)
            throw new ValidacionException(CodigosError.PlantillaInvalida, "El máximo de personas no puede ser menor que el mínimo.");
        if ((req.Actividades ?? []).Any(a => a.Dia > req.DuracionDias))
            throw new ValidacionException(CodigosError.PlantillaInvalida, $"Hay actividades después del día {req.DuracionDias}.");
    }

    /// <summary>Copia los datos y reemplaza las actividades completas (las anteriores se borran).</summary>
    private static void Aplicar(PlantillaCatalogo p, PlantillaRequest req)
    {
        p.Titulo = req.Titulo.Trim();
        p.Destino = req.Destino.Trim();
        p.DuracionDias = (byte)req.DuracionDias;
        p.PersonasMin = (byte)req.PersonasMin;
        p.PersonasMax = (byte)req.PersonasMax;
        p.CostoEstimadoPorPersona = decimal.Round(req.CostoEstimadoPorPersona, 2, MidpointRounding.AwayFromZero);
        p.Descripcion = string.IsNullOrWhiteSpace(req.Descripcion) ? null : req.Descripcion.Trim();
        p.ImagenUrl = string.IsNullOrWhiteSpace(req.ImagenUrl) ? null : req.ImagenUrl.Trim();
        p.Activa = req.Activa;
        p.Actividades.Clear();
        foreach (var a in (req.Actividades ?? []).OrderBy(a => a.Dia).ThenBy(a => a.Hora))
            p.Actividades.Add(new ActividadPlantilla { Dia = (byte)a.Dia, Hora = a.Hora, Titulo = a.Titulo.Trim(), CostoEstimado = a.CostoEstimado });
    }

    private static UsuarioAdminResponse ARespuesta(Usuario u) =>
        new(u.Id, u.Nombre, u.Correo, u.Rol, u.ProveedorAuth, u.Activo, u.FechaRegistro);

    private static NoEncontradoException PlantillaNoEncontrada() =>
        new(CodigosError.PlantillaNoEncontrada, "La plantilla no existe.");
}
