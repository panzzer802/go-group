using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Repositories;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>RF-03: foto de perfil propia (JPG o PNG, máximo 5 MB, validada por contenido).</summary>
public class FotoPerfilTests
{
    private static readonly byte[] Jpg = [0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3, 4];
    private static ArchivoSubido Archivo(byte[] b) => new(new MemoryStream(b), b.Length);

    [Fact]
    public async Task SubirFoto_LaGuarda_ReemplazaLaAnterior_YAlQuitarlaSeBorra()
    {
        var db = Fabrica.CrearDb();
        var disco = new AlmacenamientoFalso();
        var servicio = new UsuarioService(new UsuarioRepository(db), disco);
        var yo = await Fabrica.CrearUsuarioAsync(db, "Jose");

        var r = await servicio.SubirFotoAsync(yo.Id, Archivo(Jpg));
        Assert.StartsWith(UsuarioService.PrefijoFoto, r.FotoUrl);
        var primera = Assert.Single(disco.Archivos).Key;
        Assert.NotNull(await servicio.AbrirFotoAsync(r.FotoUrl![UsuarioService.PrefijoFoto.Length..]));

        r = await servicio.SubirFotoAsync(yo.Id, Archivo(Jpg));
        Assert.DoesNotContain(primera, disco.Archivos.Keys);
        Assert.Single(disco.Archivos);

        // Guardar el perfil con la misma foto se acepta; con la de otra persona, no.
        await servicio.ActualizarPerfilAsync(yo.Id, new ActualizarPerfilRequest("Jose", r.FotoUrl, "zorro"));
        await Assert.ThrowsAsync<ValidacionException>(() =>
            servicio.ActualizarPerfilAsync(yo.Id, new ActualizarPerfilRequest("Jose", UsuarioService.PrefijoFoto + new string('a', 32) + ".jpg", "zorro")));

        r = await servicio.QuitarFotoAsync(yo.Id);
        Assert.Null(r.FotoUrl);
        Assert.Empty(disco.Archivos);
    }

    [Fact]
    public async Task ArchivoQueNoEsImagen_Lanza400_YNombreRaroNoAbreNada()
    {
        var db = Fabrica.CrearDb();
        var servicio = new UsuarioService(new UsuarioRepository(db), new AlmacenamientoFalso());
        var yo = await Fabrica.CrearUsuarioAsync(db, "Jose");

        var ex = await Assert.ThrowsAsync<ValidacionException>(() => servicio.SubirFotoAsync(yo.Id, Archivo("MZ-no-es-imagen"u8.ToArray())));
        Assert.Equal(CodigosError.FotoInvalida, ex.Codigo);
        Assert.Null(await servicio.AbrirFotoAsync("../comprobantes/x.jpg"));
    }
}
