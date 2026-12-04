using System.Security.Claims;
using GoGroup.Api.Common;
using GoGroup.Api.Common.Exceptions;
using GoGroup.Api.DTOs.Requests;
using GoGroup.Api.DTOs.Responses;
using GoGroup.Api.Middleware;
using GoGroup.Api.Models.Entities;
using GoGroup.Api.Models.Enums;
using GoGroup.Tests.Utilidades;
using Microsoft.AspNetCore.Http;
using Microsoft.IdentityModel.JsonWebTokens;

namespace GoGroup.Tests;

/// <summary>Correcciones del lote 2 para la feria: vaca, código al expulsar, demo de solo lectura y registro simultáneo.</summary>
public class FeriaLote2Tests
{
    private static readonly DateOnly Inicio = new(2026, 12, 12);

    private static CrearViajeRequest Grupal() => new("Mazatlán", "Mazatlán, Sinaloa", TipoViaje.Grupal, Inicio, Inicio.AddDays(2), null);

    [Fact] // E-05
    public async Task QuienYaAporto_SaleYRegresa_SigueContandoEnLaVaca()
    {
        await using var db = Fabrica.CrearDb();
        var viajes = Fabrica.CrearViajeService(db);
        var jose = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var ana = await Fabrica.CrearUsuarioAsync(db, "Ana");
        var viaje = await viajes.CrearAsync(jose.Id, Grupal());
        await viajes.UnirseAsync(ana.Id, viaje.CodigoInvitacion!);
        db.Aportaciones.Add(new Aportacion { ViajeId = viaje.Id, UsuarioId = ana.Id, Monto = 500m, Estado = EstadoAportacion.Confirmada });
        db.Aportaciones.Add(new Aportacion { ViajeId = viaje.Id, UsuarioId = jose.Id, Monto = 500m, Estado = EstadoAportacion.Pendiente });
        await db.SaveChangesAsync();

        await viajes.QuitarMiembroAsync(viaje.Id, ana.Id, ana.Id);
        Assert.Equal(new VacaResponse(0, 1), (await viajes.ObtenerAsync(viaje.Id, jose.Id)).Vaca);
        var alRegresar = await viajes.UnirseAsync(ana.Id, viaje.CodigoInvitacion!);

        Assert.Equal(new VacaResponse(1, 2), alRegresar.Vaca);
        Assert.Equal(new VacaResponse(1, 2), (await viajes.ObtenerAsync(viaje.Id, jose.Id)).Vaca);
        Assert.Equal(new VacaResponse(1, 2), Assert.Single(await viajes.ListarMisViajesAsync(jose.Id)).Vaca);
    }

    [Fact] // S-05
    public async Task Expulsar_CambiaElCodigo_YSalirsePorSuCuentaNo()
    {
        await using var db = Fabrica.CrearDb();
        var viajes = Fabrica.CrearViajeService(db);
        var jose = await Fabrica.CrearUsuarioAsync(db, "Jose");
        var ana = await Fabrica.CrearUsuarioAsync(db, "Ana");
        var viaje = await viajes.CrearAsync(jose.Id, Grupal());
        var codigo = viaje.CodigoInvitacion!;
        await viajes.UnirseAsync(ana.Id, codigo);

        await viajes.QuitarMiembroAsync(viaje.Id, ana.Id, ana.Id); // se sale sola
        await viajes.UnirseAsync(ana.Id, codigo);                  // y puede volver
        await viajes.QuitarMiembroAsync(viaje.Id, ana.Id, jose.Id); // la expulsan

        var ex = await Assert.ThrowsAsync<NoEncontradoException>(() => viajes.UnirseAsync(ana.Id, codigo));
        Assert.Equal(CodigosError.CodigoInvalido, ex.Codigo);
        Assert.NotEqual(codigo, (await viajes.ObtenerAsync(viaje.Id, jose.Id)).CodigoInvitacion);
    }

    [Fact]
    public async Task Invitado_RecibeTokenDeSoloLectura_YNuncaDeUnAdministrador()
    {
        await using var db = Fabrica.CrearDb();
        var luis = await Fabrica.CrearUsuarioAsync(db, "Luis");

        var r = await Fabrica.CrearAuthService(db, correoInvitado: luis.Correo).EntrarComoInvitadoAsync();
        Assert.True(r.SoloLectura);
        Assert.Contains(new JsonWebTokenHandler().ReadJsonWebToken(r.Token).Claims, c => c is { Type: "solo_lectura", Value: "true" });

        luis.Rol = RolGlobal.Admin;
        await db.SaveChangesAsync();
        await Assert.ThrowsAsync<NoEncontradoException>(() => Fabrica.CrearAuthService(db, correoInvitado: luis.Correo).EntrarComoInvitadoAsync());
        // Sin Demo:CorreoInvitado (producción) la demo no existe.
        await Assert.ThrowsAsync<NoEncontradoException>(() => Fabrica.CrearAuthService(db).EntrarComoInvitadoAsync());
    }

    [Theory]
    [InlineData("GET", true, false)]
    [InlineData("POST", true, true)]
    [InlineData("PUT", true, true)]
    [InlineData("PATCH", true, true)]
    [InlineData("DELETE", true, true)]
    [InlineData("POST", false, false)] // una sesión normal no se bloquea
    public async Task TokenDeInvitado_SoloPuedeConsultar(string metodo, bool invitado, bool bloqueado)
    {
        var ctx = new DefaultHttpContext();
        ctx.Request.Method = metodo;
        ctx.User = new ClaimsPrincipal(new ClaimsIdentity(invitado ? [new Claim("solo_lectura", "true")] : [], "prueba"));
        var paso = false;
        var middleware = new SoloLecturaMiddleware(_ => { paso = true; return Task.CompletedTask; });

        if (bloqueado) await Assert.ThrowsAsync<ProhibidoException>(() => middleware.InvokeAsync(ctx));
        else await middleware.InvokeAsync(ctx);

        Assert.Equal(!bloqueado, paso);
    }
}
