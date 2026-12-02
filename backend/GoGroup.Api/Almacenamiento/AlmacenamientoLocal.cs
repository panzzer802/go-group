using Microsoft.AspNetCore.StaticFiles;
using Microsoft.Extensions.Options;

namespace GoGroup.Api.Almacenamiento;

public sealed class AlmacenamientoSettings
{
    public const string Seccion = "Almacenamiento";
    /// <summary>Carpeta raíz relativa al proyecto (ContentRoot).</summary>
    public string RutaLocal { get; set; } = "wwwroot/uploads";
}

/// <summary>
/// Guarda los archivos en el disco del servidor: wwwroot/uploads/&lt;carpeta&gt;/&lt;guid&gt;.&lt;ext&gt;.
/// La API NO usa UseStaticFiles, así que estos archivos no se pueden descargar por URL directa:
/// solo a través del endpoint protegido que revisa que seas integrante del viaje.
/// La clave guardada en la BD es "carpeta/guid.ext" (sin la ruta del disco).
/// </summary>
public sealed class AlmacenamientoLocal(IWebHostEnvironment entorno, IOptions<AlmacenamientoSettings> opciones) : IAlmacenamientoArchivos
{
    private static readonly FileExtensionContentTypeProvider Tipos = new();
    private readonly string raiz = Path.GetFullPath(Path.Combine(entorno.ContentRootPath, opciones.Value.RutaLocal));

    public async Task<ArchivoGuardado> GuardarAsync(Stream contenido, string carpeta, string extension, string contentType, CancellationToken ct = default)
    {
        // Nombre aleatorio: el nombre original del archivo nunca se usa (evita rutas maliciosas y colisiones).
        var clave = $"{carpeta}/{Guid.NewGuid():N}{extension}";
        var ruta = RutaSegura(clave);
        Directory.CreateDirectory(Path.GetDirectoryName(ruta)!);
        await using var destino = new FileStream(ruta, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, useAsync: true);
        await contenido.CopyToAsync(destino, ct);
        return new ArchivoGuardado(clave, contentType);
    }

    public Task<ArchivoLeido?> AbrirAsync(string clave, CancellationToken ct = default)
    {
        var ruta = RutaSegura(clave);
        if (!File.Exists(ruta)) return Task.FromResult<ArchivoLeido?>(null);
        var tipo = Tipos.TryGetContentType(ruta, out var t) ? t : "application/octet-stream";
        Stream flujo = new FileStream(ruta, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, useAsync: true);
        return Task.FromResult<ArchivoLeido?>(new ArchivoLeido(flujo, tipo));
    }

    public Task EliminarAsync(string clave, CancellationToken ct = default)
    {
        var ruta = RutaSegura(clave);
        if (File.Exists(ruta)) File.Delete(ruta);
        return Task.CompletedTask;
    }

    /// <summary>Convierte la clave en ruta y verifica que no se salga de la carpeta raíz ("../").</summary>
    private string RutaSegura(string clave)
    {
        var ruta = Path.GetFullPath(Path.Combine(raiz, clave));
        if (!ruta.StartsWith(raiz + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Clave de archivo inválida.");
        return ruta;
    }
}
