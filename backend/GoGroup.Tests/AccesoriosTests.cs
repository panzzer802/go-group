using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.Repositories;
using GoGroup.Api.Services;
using GoGroup.Tests.Utilidades;

namespace GoGroup.Tests;

/// <summary>Accesorios del avatar (RF-06): lista cerrada y uno por zona.</summary>
public class AccesoriosTests
{
    private static ActualizarPerfilRequest Perfil(params string[]? accesorios) => new("Jose", null, "panda", accesorios);

    [Fact]
    public async Task ActualizarPerfil_UnAccesorioPorZona_SeGuardaYSeDevuelve()
    {
        await using var db = Fabrica.CrearDb();
        var yo = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var servicio = new UsuarioService(new UsuarioRepository(db));

        var r = await servicio.ActualizarPerfilAsync(yo.Id, Perfil("Gorra", "lentes", "bufanda"));

        Assert.Equal(["gorra", "lentes", "bufanda"], r.AvatarAccesorios);
        Assert.Equal("gorra,lentes,bufanda", db.Usuarios.Single(u => u.Id == yo.Id).AvatarAccesorios);
    }

    [Theory]
    [InlineData("gorra|sombrero")] // dos en la cabeza
    [InlineData("corona")]         // no existe
    public async Task ActualizarPerfil_AccesoriosInvalidos_LanzaAccesorioInvalido400(string lista)
    {
        await using var db = Fabrica.CrearDb();
        var yo = await Fabrica.CrearUsuarioAsync(db, "Jose");

        var ex = await Assert.ThrowsAsync<ValidacionException>(() =>
            new UsuarioService(new UsuarioRepository(db)).ActualizarPerfilAsync(yo.Id, Perfil(lista.Split('|'))));

        Assert.Equal(CodigosError.AccesorioInvalido, ex.Codigo);
    }

    [Fact]
    public async Task ActualizarPerfil_SinCampoConserva_YListaVaciaQuitaTodos()
    {
        await using var db = Fabrica.CrearDb();
        var yo = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var servicio = new UsuarioService(new UsuarioRepository(db));
        await servicio.ActualizarPerfilAsync(yo.Id, Perfil("lentes"));

        var conserva = await servicio.ActualizarPerfilAsync(yo.Id, new ActualizarPerfilRequest("Jose G.", null, "panda"));
        Assert.Equal(["lentes"], conserva.AvatarAccesorios);

        var quita = await servicio.ActualizarPerfilAsync(yo.Id, Perfil());
        Assert.Empty(quita.AvatarAccesorios);
    }
}
