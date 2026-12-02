namespace GoGroup.Api.Almacenamiento;

/// <summary>Archivo guardado: la clave para recuperarlo y su tipo MIME.</summary>
public sealed record ArchivoGuardado(string Clave, string ContentType);

/// <summary>Archivo leído: su contenido y su tipo MIME. Quien lo recibe cierra el Stream.</summary>
public sealed record ArchivoLeido(Stream Contenido, string ContentType);

/// <summary>
/// Dónde se guardan los archivos subidos (comprobantes de la vaca). Los Services solo conocen
/// esta interfaz: hoy la implementación es local (<see cref="AlmacenamientoLocal"/>) y después se
/// puede cambiar por Azure Blob Storage registrando otra clase en Program.cs, sin tocar los Services.
/// </summary>
public interface IAlmacenamientoArchivos
{
    /// <summary>Guarda el contenido en <paramref name="carpeta"/> con un nombre aleatorio y devuelve su clave.</summary>
    Task<ArchivoGuardado> GuardarAsync(Stream contenido, string carpeta, string extension, string contentType, CancellationToken ct = default);

    /// <summary>Abre el archivo de la clave; null si no existe.</summary>
    Task<ArchivoLeido?> AbrirAsync(string clave, CancellationToken ct = default);

    Task EliminarAsync(string clave, CancellationToken ct = default);
}
